import { Hono } from "hono";
import { HTTPException } from "hono/http-exception";
import { APIError } from "better-auth/api";
import { beforeEach, expect, it, vi } from "vitest";
import z from "@gorth-com/structure/cores/zod";

const state = vi.hoisted(() => ({
  role: "master",
  authenticated: true,
  development: false,
  publish: vi.fn(),
  create: vi.fn(),
  update: vi.fn(),
  adopt: vi.fn(),
  link: vi.fn(),
  unlink: vi.fn(),
  audit: vi.fn(),
}));
vi.mock("server-only", () => ({}));
vi.mock("@/utils/environment", async (original) => ({
  ...(await original<typeof import("@/utils/environment")>()),
  get isDevelopment() {
    return state.development;
  },
}));
vi.mock("@/database", () => ({ database: {} }));
vi.mock("@/services/session-management", () => ({
  rawRequireAdminSession: async () => {
    if (!state.authenticated) throw new HTTPException(401);
    if (!["admin", "master"].includes(state.role)) throw new HTTPException(403);
    return { id: "c50d1ac3-bc90-4b7d-8efa-c81b67f0c3ed", role: state.role };
  },
}));
vi.mock("@/models/oauth-scope-revision", () => ({
  rawListOAuthScopeRevisionsManagement: async () => ({
    active: { revision: 1, scopes: ["openid"] },
    revisions: [],
  }),
  rawPublishOAuthScopeRevisionManagement: state.publish,
}));
vi.mock("@/models/oauth-client", async (original) => ({
  ...(await original<typeof import("@/models/oauth-client")>()),
  rawCreateSsoApplicationManagement: state.create,
  rawUpdateSsoApplicationManagement: state.update,
  rawAdoptOAuthClientManagement: state.adopt,
}));
vi.mock("@/models/oauth-binding", () => ({
  rawListOAuthBindingsManagement: async () => [],
  rawLinkOAuthBindingManagement: state.link,
  rawUnlinkOAuthBindingManagement: state.unlink,
}));
vi.mock("@/models/audit-log", () => ({
  rawRecordAuditManagement: state.audit,
  rawNewAuditRequestId: () => "fixture",
}));
import { adminRoute as routes } from "@/routes/admin";
const id = "c50d1ac3-bc90-4b7d-8efa-c81b67f0c3ed";
const app = new Hono()
  .route("/internal/admin", routes)
  .onError((error, ctx) =>
    error instanceof HTTPException
      ? error.getResponse()
      : error instanceof z.ZodError
        ? ctx.json({ error: "invalid_request" }, 400)
        : ctx.json({ error: "unexpected" }, 500),
  );
const request = (path: string, method = "GET", body?: unknown) =>
  app.request("/internal/admin/" + path, {
    method,
    headers: { "content-type": "application/json", cookie: "fixture-session" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
beforeEach(() => {
  state.role = "master";
  state.authenticated = true;
  state.development = false;
  state.publish.mockReset().mockResolvedValue({ revision: 2 });
  state.create.mockReset().mockResolvedValue({ id });
  state.update.mockReset().mockResolvedValue({ id });
  state.adopt.mockReset().mockResolvedValue({ id });
  state.link.mockReset().mockResolvedValue({ linked: true });
  state.unlink.mockReset().mockResolvedValue({ unlinked: true });
  state.audit.mockReset().mockResolvedValue(undefined);
});
it.each(["master", "admin"])(
  "allows %s to create a client and preserves native registration rejections",
  async (role) => {
    state.role = role;
    const payload = {
      name: "Fixture client",
      redirectUris: ["https://app.fixture.test/auth/callback"],
    };
    const created = await request("oauth/client", "POST", payload);
    expect(created.status).toBe(200);
    expect(await created.json()).toMatchObject({ data: { id } });

    state.create.mockRejectedValueOnce(
      new APIError("BAD_REQUEST", {
        error: "invalid_client_metadata",
        error_description: "Native validation details",
      }),
    );
    const rejected = await request("oauth/client", "POST", payload);
    expect(rejected.status).toBe(400);
    expect(await rejected.json()).toEqual({ error: "invalid_client_metadata" });

    state.create.mockRejectedValueOnce(new Error("Storage unavailable"));
    expect((await request("oauth/client", "POST", payload)).status).toBe(500);
  },
);
it("includes the native metadata validation reason during local development", async () => {
  state.development = true;
  const description =
    "client_credentials_scopes requires the client_credentials grant";
  state.create.mockRejectedValueOnce(
    new APIError("BAD_REQUEST", {
      error: "invalid_client_metadata",
      error_description: description,
    }),
  );
  const rejected = await request("oauth/client", "POST", {
    name: "Fixture client",
    redirectUris: ["https://app.fixture.test/auth/callback"],
  });
  expect(rejected.status).toBe(400);
  expect(await rejected.json()).toEqual({
    error: "invalid_client_metadata",
    error_description: description,
  });
});
it("returns the native backchannel validation error as a 400 on client update", async () => {
  state.role = "admin";
  state.update.mockRejectedValueOnce(
    new APIError("BAD_REQUEST", {
      error: "invalid_client_metadata",
      error_description: "backchannel_logout_requires_public_https",
    }),
  );
  const response = await request(`oauth/client/${id}`, "PATCH", {
    clientCredentialsScopes: ["chat:dispatch"],
  });
  expect(response.status).toBe(400);
  expect(await response.json()).toEqual({
    error: "backchannel_logout_requires_public_https",
  });
});

it("allows admin and master to publish scopes and adopt clients", async () => {
  const payload = {
    baseRevision: 1,
    scopes: ["openid", "profile", "email", "offline_access", "new:read"],
  };
  state.authenticated = false;
  expect((await request("oauth/scope")).status).toBe(401);
  expect((await request("oauth/scope", "POST", payload)).status).toBe(401);
  state.authenticated = true;
  for (const role of ["user", "vice"]) {
    state.role = role;
    expect((await request("oauth/scope")).status).toBe(403);
    expect((await request("oauth/scope", "POST", payload)).status).toBe(403);
    expect((await request(`oauth/client/${id}/management`, "POST")).status).toBe(403);
  }
  expect(state.publish).not.toHaveBeenCalled();
  expect(state.adopt).not.toHaveBeenCalled();
  for (const role of ["admin", "master"]) {
    state.role = role;
    expect((await request("oauth/scope")).status).toBe(200);
    expect((await request("oauth/scope", "POST", payload)).status).toBe(201);
    expect((await request(`oauth/client/${id}/management`, "POST")).status).toBe(200);
  }
});
it("validates publication and links, and fails closed when audit intent cannot be stored", async () => {
  expect(
    (
      await request("oauth/scope", "POST", {
        baseRevision: 1,
        scopes: ["bad scope"],
      })
    ).status,
  ).toBe(400);
  expect(state.publish).not.toHaveBeenCalled();
  expect(
    (await request(`oauth/client/${id}/resource/not-a-uuid`, "POST")).status,
  ).toBe(400);
  expect(state.link).not.toHaveBeenCalled();
  const path = `oauth/client/${id}/resource/${id}`;
  expect((await request(path, "POST")).status).toBe(200);
  expect(state.link.mock.calls[0].slice(0, 2)).toEqual([id, id]);
  expect((await request(path, "DELETE")).status).toBe(200);
  state.audit.mockRejectedValue(new HTTPException(503));
  state.link.mockClear();
  expect((await request(path, "POST")).status).toBe(503);
  expect(state.link).not.toHaveBeenCalled();
});
