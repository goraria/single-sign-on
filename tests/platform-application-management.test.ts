import { Hono } from "hono";
import { HTTPException } from "hono/http-exception";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { oauthProvider } from "@better-auth/oauth-provider";
import { betterAuth } from "better-auth";
import { memoryAdapter } from "better-auth/adapters/memory";
import { encodeBasicCredentials } from "better-auth/oauth2";
import { jwt } from "better-auth/plugins/jwt";
import { decodeJwt, decodeProtectedHeader } from "@gorth-com/structure/cores/jose";

const mock = vi.hoisted(() => ({
  fetch: vi.fn(),
  token: vi.fn(),
  resource: vi.fn(),
  directory: vi.fn(),
  session: vi.fn(),
  lookup: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("@gorth-com/structure/utils/requester", () => ({ createFetcher: () => mock.fetch }));
vi.mock("@/lib/auth/server", () => ({ authServer: { api: { oauth2Token: mock.token } } }));
vi.mock("@/models/oauth-resource", () => ({ rawRequireOAuthResourceById: mock.resource }));
vi.mock("@/services/application-directory", () => ({ rawGetApplicationDirectory: mock.directory }));
vi.mock("@/models/oauth-client", () => ({ rawRequireOAuthClientById: async () => ({ clientId: "chat" }) }));
vi.mock("@/services/session-management", () => ({ rawRequireAdminSession: mock.session }));
vi.mock("node:dns/promises", () => ({ lookup: mock.lookup }));
vi.mock("@/utils/environment", () => ({
  appUrl: "https://sso.example.com",
  betterAuthUrl: "https://sso.example.com",
  isDevelopment: false,
  oauthClientId: "sso-manager",
  oauthClientSecret: "fixture-only",
}));

import { rawManagePlatformApplications, rawSyncChangedBinding } from "@/services/platform-application";
import { fetchPlatformService } from "@/modules/principle/platform-service-transport";
import { actListPlatformApplications, actUpdatePlatformApplications } from "@/controllers/platform-application";
import { requireAdmin } from "@/middlewares/admin";
import { createPlatformApplicationClaimExtension } from "@/lib/auth/server/platform-application-claims";

const resourceId = "1a0aec09-6dcd-42a2-86a3-30d3799fa5de";
const identifier = "https://notification.example.com";
const row = {
  id: "62acde9a-2b51-4f0c-994f-ababbcecc2cb",
  clientId: "chat",
  application: "chat",
  enabled: true,
  machineEnabled: false,
  sortOrder: 0,
};
const app = new Hono();
app.get("/:id", requireAdmin(), actListPlatformApplications);
app.post("/:id", requireAdmin(), actUpdatePlatformApplications);
app.patch("/:id", requireAdmin(), actUpdatePlatformApplications);

beforeEach(() => {
  vi.resetAllMocks();
  mock.resource.mockResolvedValue({ identifier, disabled: false, serviceKey: "notify", environment: "production" });
  mock.directory.mockResolvedValue({ services: { notify: {
    audience: identifier, clientBindings: { chat: "chat" }, machineClientIds: [],
  } } });
  mock.token.mockResolvedValue({ access_token: "test-token", token_type: "Bearer" });
  mock.fetch.mockImplementation(async () => Response.json({ items: [row] }));
  mock.session.mockResolvedValue({ id: "admin", role: "admin" });
});

describe("platform application management", () => {
  it("obtains an audience-scoped read token and sends only the bearer credential", async () => {
    expect(await rawManagePlatformApplications(resourceId)).toEqual({ items: [row] });
    expect(mock.token).toHaveBeenCalledWith(expect.objectContaining({
      body: { grant_type: "client_credentials", resource: identifier, scope: "service:sso:read" },
    }));
    expect(mock.fetch).toHaveBeenCalledWith(expect.objectContaining({
      url: new URL("/internal/platform-application", identifier),
      method: "GET",
      headers: { authorization: "Bearer test-token" },
      customFetchImpl: fetchPlatformService,
    }));
  });

  it("checks the enabled SSO binding and scope eligibility before granting machine access", async () => {
    await expect(rawManagePlatformApplications(resourceId, { id: row.id, machineEnabled: true }))
      .rejects.toMatchObject({ status: 422 });
    expect(mock.fetch).toHaveBeenCalledTimes(1);
    expect(mock.directory).toHaveBeenCalledWith("production");
    mock.directory.mockResolvedValue({ services: { notify: { audience: identifier, clientBindings: { chat: "chat" }, machineClientIds: ["chat"] } } });
    await rawManagePlatformApplications(resourceId, { id: row.id, machineEnabled: true });
    expect(mock.token).toHaveBeenLastCalledWith(expect.objectContaining({
      body: { grant_type: "client_credentials", resource: identifier, scope: "service:sso:write" },
    }));
    expect(mock.fetch).toHaveBeenLastCalledWith(expect.objectContaining({ method: "PATCH" }));
  });

  it("uses only the trusted directory for additions and revocations", async () => {
    mock.directory.mockResolvedValue({ services: { notify: {
      audience: identifier, clientBindings: { video: "video" }, machineClientIds: ["commerce"],
    } } });
    const post = (origin: string) => app.request("/" + resourceId, {
      method: "POST", headers: { origin, "content-type": "application/json" }, body: JSON.stringify({ sync: true }),
    });
    expect((await post("https://other.example.com")).status).toBe(403);
    expect(mock.token).not.toHaveBeenCalled();
    expect((await post("https://sso.example.com")).status).toBe(200);
    expect(mock.fetch).toHaveBeenLastCalledWith(expect.objectContaining({
      method: "POST", body: JSON.stringify({ bindings: [
        { clientId: "chat", application: null, machineEnabled: false },
        { clientId: "commerce", application: null, machineEnabled: true },
        { clientId: "video", application: "video", machineEnabled: false },
      ] }),
    }));
  });

  it("syncs only the changed binding and reports an unavailable service for retry", async () => {
    expect(await rawSyncChangedBinding(resourceId, "record-id")).toBe("synced");
    expect(mock.fetch).toHaveBeenCalledTimes(1);
    expect(mock.fetch).toHaveBeenCalledWith(expect.objectContaining({
      method: "POST", body: JSON.stringify({
        bindings: [{ clientId: "chat", application: "chat", machineEnabled: false }],
      }),
    }));
    mock.directory.mockResolvedValue({ services: { notify: {
      audience: identifier, clientBindings: {}, machineClientIds: [],
    } } });
    mock.fetch.mockRejectedValueOnce(new Error("service unavailable"));
    expect(await rawSyncChangedBinding(resourceId, "record-id")).toBe("pending");
    expect(mock.fetch).toHaveBeenLastCalledWith(expect.objectContaining({
      method: "POST", body: JSON.stringify({
        bindings: [{ clientId: "chat", application: null, machineEnabled: false }],
      }),
    }));
  });

  it("refuses to restore stale machine access when enabling an existing row", async () => {
    mock.fetch.mockResolvedValueOnce(Response.json({ items: [{ ...row, enabled: false, machineEnabled: true }] }));
    await expect(rawManagePlatformApplications(resourceId, { id: row.id, enabled: true }))
      .rejects.toMatchObject({ status: 422 });
    expect(mock.fetch).toHaveBeenCalledTimes(1);
  });

  it("preserves conflicts from the service", async () => {
    mock.fetch.mockResolvedValueOnce(new Response(null, { status: 409 }));
    await expect(rawManagePlatformApplications(resourceId, { before: [row.id], after: [row.id] }))
      .rejects.toMatchObject({ status: 409 });
  });

  it("rejects an unauthorized session before calling the service", async () => {
    mock.session.mockRejectedValue(new HTTPException(403));
    expect((await app.request("/" + resourceId)).status).toBe(403);
    expect(mock.token).not.toHaveBeenCalled();
  });

  it("rejects a mutation from another origin even with an authorized session", async () => {
    expect((await app.request("/" + resourceId, {
      method: "PATCH",
      headers: { origin: "https://other.example.com", "content-type": "application/json" },
      body: JSON.stringify({ id: row.id, enabled: false }),
    })).status).toBe(403);
    expect(mock.token).not.toHaveBeenCalled();
  });

  it("declines a registered host that resolves to a private address", async () => {
    mock.lookup.mockResolvedValue([{ address: "127.0.0.1", family: 4 }]);
    await expect(fetchPlatformService(identifier, { headers: { authorization: "Bearer test-token" } }))
      .rejects.toThrow("platform_service_network_not_allowed");
  });

  it("issues a native machine token only after the client is linked to the resource", async () => {
    const scope = "service:sso:write";
    const managementClientId = "sso-manager";
    const auth = betterAuth({
      baseURL: "https://sso.example.com",
      basePath: "/auth",
      secret: "fixture-auth-secret-platform-application-management",
      database: memoryAdapter({
        user: [], account: [], session: [], verification: [], jwks: [],
        oauthClient: [], oauthResource: [], oauthClientResource: [],
        oauthAccessToken: [], oauthRefreshToken: [], oauthConsent: [],
      }),
      emailAndPassword: { enabled: true },
      plugins: [jwt(), oauthProvider({
        extensions: [createPlatformApplicationClaimExtension(managementClientId)],
        generateClientId: vi.fn()
          .mockReturnValueOnce(managementClientId)
          .mockReturnValueOnce("consumer-client"),
        loginPage: "/sign-in",
        consentPage: "/consent",
        scopes: [scope],
        enforcePerClientResources: true,
        m2mAccessTokenExpiresIn: 600,
        clientPrivileges: async () => true,
        resourcePrivileges: async () => true,
      })],
      logger: { disabled: true },
    });
    const signup = await auth.api.signUpEmail({
      body: { email: "admin@example.com", name: "Admin", password: "fixture-password-only" },
      returnHeaders: true,
    });
    const headers = new Headers({
      cookie: signup.headers.getSetCookie().map((cookie) => cookie.split(";")[0]).join("; "),
    });
    await auth.api.adminCreateOAuthResource({
      headers,
      body: { identifier, name: "Notification" },
    });
    const createMachineClient = () => auth.api.adminCreateOAuthClient({
      headers,
      body: {
        client_name: "Platform manager",
        token_endpoint_auth_method: "client_secret_basic",
        grant_types: ["client_credentials"],
        response_types: [],
        scope,
        client_credentials_scopes: [scope],
      },
    });
    const client = await createMachineClient();
    const tokenBody = { grant_type: "client_credentials", resource: identifier, scope };
    const requestToken = (credential = client) => auth.api.oauth2Token({
      asResponse: false,
      request: new Request("https://sso.example.com/auth/oauth2/token", {
        method: "POST",
        headers: { authorization: encodeBasicCredentials(credential.client_id, credential.client_secret!) },
        body: new URLSearchParams(tokenBody),
      }),
      body: tokenBody,
    });
    await expect(requestToken()).rejects.toMatchObject({ body: { error: "invalid_target" } });
    await auth.api.adminLinkClientResource({
      headers,
      params: { identifier: encodeURIComponent(identifier), client_id: client.client_id },
    });
    const { access_token } = await requestToken();
    expect(decodeProtectedHeader(access_token).typ).toBe("at+jwt");
    expect(decodeJwt(access_token)).toMatchObject({
      iss: "https://sso.example.com/auth",
      aud: identifier,
      azp: client.client_id,
      sub: client.client_id,
      scope,
      "urn:gorth:platform-application:management": true,
    });

    await auth.api.adminUpdateOAuthResource({
      headers,
      params: { identifier: encodeURIComponent(identifier) },
      body: { customClaims: { "urn:gorth:platform-application:management": true } },
    });
    const otherClient = await createMachineClient();
    await auth.api.adminLinkClientResource({
      headers,
      params: { identifier: encodeURIComponent(identifier), client_id: otherClient.client_id },
    });
    await expect(requestToken(otherClient)).rejects.toMatchObject({ body: { error: "invalid_scope" } });
  });
});
