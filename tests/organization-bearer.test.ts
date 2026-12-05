import { beforeAll, beforeEach, expect, it, vi } from "vitest";
import {
  generateKeyPair,
  exportJWK,
  SignJWT,
} from "@gorth-com/structure/cores/jose";
const registry = vi.hoisted(() => vi.fn());
const audiences = vi.hoisted(() => vi.fn());
vi.mock("server-only", () => ({}));
vi.mock("@/utils/environment", () => ({
  betterAuthUrl: "https://sso-bearer.test",
}));
vi.mock("@/services/organization-access", () => ({
  rawGetCommerceRegistration: registry,
  rawUpdateCommerceTeamRole: vi.fn(),
}));
vi.mock("@/models/oauth-resource", () => ({
  rawListEnabledCommerceAudiences: audiences,
}));
// Keep service errors real without loading the database in this verifier suite.
vi.mock("@/models/index", async () => {
  const { HTTPException } = await import("hono/http-exception");
  return {
    rawCreateServiceError: (
      message: string,
      status: InstanceType<typeof HTTPException>["status"],
    ) => new HTTPException(status, { message }),
  };
});
import { requireCommerceUser } from "@/lib/auth/server/organization-access";
let keys: Awaited<ReturnType<typeof generateKeyPair>>,
  jwk: Record<string, unknown>;
const resource = "https://commerce.test",
  client = "gorth-online-marketplace-solution",
  subject = crypto.randomUUID();
beforeAll(async () => {
  keys = await generateKeyPair("ES256");
  jwk = {
    ...(await exportJWK(keys.publicKey)),
    kid: "commerce-sso",
    alg: "ES256",
  };
});
beforeEach(() => {
  audiences.mockReset().mockResolvedValue([resource]);
  registry.mockReset().mockImplementation(async (_resource, id) => {
    if (id.endsWith("-attacker") || id === "foreign")
      throw Object.assign(new Error("unregistered"), { status: 403 });
    return "marketplace";
  });
  vi.spyOn(globalThis, "fetch").mockResolvedValue(
    Response.json({ keys: [jwk] }),
  );
});
async function request(
  override: Record<string, unknown> = {},
  headers: Record<string, string | undefined> = {},
) {
  const now = Math.floor(Date.now() / 1000),
    token = await new SignJWT({
      iss: "https://sso-bearer.test/auth",
      aud: resource,
      sub: subject,
      azp: client,
      scope: "marketplace:read",
      iat: now,
      exp: now + 120,
      ...override,
    })
      .setProtectedHeader({ alg: "ES256", typ: "at+jwt", kid: "commerce-sso" })
      .sign(keys.privateKey);
  return new Request(
    "https://sso-bearer.test/external/organization/authorization",
    {
      headers: {
        Authorization: "Bearer " + token,
        ...Object.fromEntries(
          Object.entries(headers).filter(([, v]) => v !== undefined),
        ),
      } as Record<string, string>,
    },
  );
}
it("uses native Better Auth verification and exact persisted client/resource", async () => {
  expect(await requireCommerceUser(await request())).toEqual({
    subject,
    resource,
  });
  expect(registry).toHaveBeenCalledWith(resource, client);
});
it("accepts the exact local Marketplace client without classifying it as Restaurant", async () => {
  const local = client + "-local";
  expect(
    await requireCommerceUser(
      await request({ azp: local }),
    ),
  ).toMatchObject({ subject, resource });
  expect(registry).toHaveBeenCalledWith(resource, local);
  await expect(
    requireCommerceUser(
      await request({ azp: local, scope: "restaurant:read" }),
    ),
  ).rejects.toBeDefined();
  await expect(
    requireCommerceUser(
      await request({ azp: local + "-attacker" }),
    ),
  ).rejects.toMatchObject({ status: 403 });
});
it("accepts an exact unified client binding but still rejects machine identity and wrong scopes", async () => {
  const id = "native-unified-marketplace";
  expect(
    await requireCommerceUser(await request({ azp: id })),
  ).toMatchObject({ subject, resource });
  for (const claims of [
    { sub: id },
    { scope: "restaurant:read" },
    { azp: "foreign", client_id: id },
  ]) {
    await expect(
      requireCommerceUser(await request({ azp: id, ...claims })),
    ).rejects.toBeDefined();
  }
});
it("checks the application scope returned by the registry for an arbitrary client ID", async () => {
  registry.mockResolvedValueOnce("restaurant");
  const id = "new-generated-restaurant-client";
  expect(
    await requireCommerceUser(
      await request({ azp: id, scope: "restaurant:read" }),
    ),
  ).toMatchObject({ subject, resource });
  registry.mockResolvedValueOnce("restaurant");
  await expect(
    requireCommerceUser(
      await request({ azp: id }),
    ),
  ).rejects.toBeDefined();
});
it.each([
  { aud: "https://other.test" },
  { iss: "https://evil.test/auth" },
  { scope: "restaurant:read" },
  { sub: client },
  { azp: "foreign" },
  { azp: undefined, client_id: client },
  { iat: 1, exp: 9999999999 },
  { exp: 1 },
])("rejects incorrect native claims %j", async (claims) => {
  await expect(
    requireCommerceUser(await request(claims)),
  ).rejects.toBeDefined();
});
it.each([
  { Cookie: "session=x" },
  { Origin: "https://app.test" },
  { "sec-fetch-site": "same-origin" },
])("denies browser/cookie access %j", async (headers) => {
  await expect(
    requireCommerceUser(await request({}, headers)),
  ).rejects.toMatchObject({ status: 403 });
  expect(registry).not.toHaveBeenCalled();
});
it("rejects an unregistered or disabled binding after verification", async () => {
  registry.mockRejectedValue(new Error("disabled"));
  await expect(requireCommerceUser(await request())).rejects.toBeDefined();
});

it("accepts a token with a single registered Commerce audience and rejects ambiguous audiences", async () => {
  const second = "https://other-commerce.test";
  audiences.mockResolvedValue([resource, second]);
  expect(
    await requireCommerceUser(await request({ aud: [resource, "https://sso-bearer.test/auth/oauth2/userinfo"] })),
  ).toMatchObject({ resource, subject });
  registry.mockClear();
  await expect(
    requireCommerceUser(await request({ aud: [resource, second] })),
  ).rejects.toMatchObject({ status: 403 });
  expect(registry).not.toHaveBeenCalled();
});
