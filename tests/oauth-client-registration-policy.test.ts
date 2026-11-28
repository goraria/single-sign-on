import { vi } from "vitest"
vi.mock("server-only", () => ({}))
import { randomBytes } from "node:crypto"
import { beforeAll, expect, it } from "vitest"
import { betterAuth } from "better-auth"
import { memoryAdapter } from "better-auth/adapters/memory"
import { jwt } from "better-auth/plugins/jwt"
import { oauthProvider } from "@better-auth/oauth-provider"
import { createOAuthClientRegistrationPolicy } from "@/lib/auth/server/client-registration"
import { allowLocalAppRedirect } from "@/utils/formatter"

const db: Record<string, unknown[]> = Object.fromEntries(
  [
    "user",
    "session",
    "account",
    "verification",
    "jwks",
    "oauthClient",
    "oauthResource",
    "oauthClientResource",
    "oauthAccessToken",
    "oauthRefreshToken",
    "oauthConsent",
  ].map((key) => [key, []])
)
const administrators = new Set<string>()
const auth = betterAuth({
  baseURL: "https://registry.fixture.test",
  basePath: "/auth",
  secret: randomBytes(48).toString("base64url"),
  database: memoryAdapter(db),
  emailAndPassword: { enabled: true },
  hooks: {
    before: createOAuthClientRegistrationPolicy({
      getAdministratorRole: async (id) =>
        id && administrators.has(id) ? "admin" : null,
    }),
  },
  plugins: [
    jwt(),
    oauthProvider({
      loginPage: "/sign-in",
      consentPage: "/consent",
      scopes: ["openid", "chat:dispatch"],
      allowInsecureRedirectUri: allowLocalAppRedirect,
      // Intentionally permissive here: prove the registration policy itself blocks non-admin local access.
      clientPrivileges: async () => true,
      clientReference: async () => "fixture-administration",
    }),
  ],
  logger: { disabled: true },
  rateLimit: { enabled: false },
})
let adminHeaders: Headers
let memberHeaders: Headers
beforeAll(async () => {
  for (const role of ["admin", "member"]) {
    const signup = await auth.api.signUpEmail({
      body: {
        name: role,
        email: `${role}@registry.fixture.test`,
        password: "Fixture-password-2026-only!",
      },
      returnHeaders: true,
    })
    const headers = new Headers({
      cookie: signup.headers
        .getSetCookie()
        .map((c) => c.split(";")[0])
        .join("; "),
    })
    if (role === "admin") {
      administrators.add(signup.response.user.id)
      adminHeaders = headers
    } else memberHeaders = headers
  }
})

const localRegistration = {
  client_name: "Arbitrary application name",
  redirect_uris: ["http://127.12.34.56:62000/custom/callback?flow=login"],
  post_logout_redirect_uris: ["http://127.12.34.56:62000/signed-out"],
  token_endpoint_auth_method: "client_secret_basic" as const,
  require_pkce: true,
  metadata: { environment: "local" },
  scope: "openid",
}

it("registers an arbitrary generated ID and loopback port for an authenticated administrator", async () => {
  const client = await auth.api.adminCreateOAuthClient({
    headers: adminHeaders,
    body: localRegistration,
  })
  expect(client.client_id).toBeTruthy()
  expect(client.redirect_uris).toEqual(localRegistration.redirect_uris)
  const context = await auth.$context
  expect(
    await context.adapter.findOne({
      model: "oauthClient",
      where: [{ field: "clientId", value: client.client_id }],
    })
  ).toMatchObject({ metadata: { environment: "local" } })
})

it("requires a real administrative session for a local registration, including native server APIs", async () => {
  for (const headers of [new Headers(), memberHeaders]) {
    await expect(
      auth.api.adminCreateOAuthClient({ headers, body: localRegistration })
    ).rejects.toMatchObject({ statusCode: 403 })
  }
})

it("accepts the Video localhost callback without a backchannel logout URL", async () => {
  const redirectUri = "http://localhost:3031/auth/callback/gorth"
  const client = await auth.api.adminCreateOAuthClient({
    headers: adminHeaders,
    body: {
      ...localRegistration,
      redirect_uris: [redirectUri],
      post_logout_redirect_uris: ["http://localhost:3031/"],
      grant_types: ["authorization_code", "refresh_token", "client_credentials"],
      response_types: ["code"],
    },
  })
  expect(client.redirect_uris).toEqual([redirectUri])
  expect(client.backchannel_logout_uri).toBeUndefined()
})

it("updates machine scopes for a loopback client with no backchannel URL", async () => {
  const client = await auth.api.adminCreateOAuthClient({
    headers: adminHeaders,
    body: {
      ...localRegistration,
      grant_types: ["authorization_code", "refresh_token", "client_credentials"],
      response_types: ["code"],
    },
  })
  const updated = await auth.api.adminUpdateOAuthClient({
    headers: adminHeaders,
    body: {
      client_id: client.client_id,
      update: { client_credentials_scopes: ["chat:dispatch"] },
    },
  })
  expect(updated.client_credentials_scopes).toEqual(["chat:dispatch"])
  expect(updated.redirect_uris).toEqual(localRegistration.redirect_uris)
  expect(updated.backchannel_logout_uri).toBeUndefined()
})

it.each([
  { metadata: { environment: "production" } },
  { metadata: {} },
  { metadata: { environment: "staging" } },
  { redirect_uris: ["http://external.fixture.test/callback"] },
  { redirect_uris: ["http://192.168.1.1/callback"] },
  { redirect_uris: ["http://localhost:62000/callback#"] },
  { redirect_uris: ["http://localhost:62000/*"] },
  { post_logout_redirect_uris: ["https://external.fixture.test/logout"] },
  { backchannel_logout_uri: "http://localhost:3031/auth/sign-out/back-channel" },
  { backchannel_logout_uri: "http://external.fixture.test/logout" },
])(
  "rejects inconsistent environment or unsafe registration: %j",
  async (patch) => {
    const count = db.oauthClient.length
    await expect(
      auth.api.adminCreateOAuthClient({
        headers: adminHeaders,
        body: { ...localRegistration, ...patch },
      })
    ).rejects.toMatchObject({ statusCode: 400 })
    expect(db.oauthClient).toHaveLength(count)
  }
)

it("validates updates against the stored registration rather than only the submitted fields", async () => {
  const client = await auth.api.adminCreateOAuthClient({
    headers: adminHeaders,
    body: localRegistration,
  })
  for (const update of [
    { metadata: { environment: "production" } },
    { metadata: {} },
    { redirect_uris: ["https://external.fixture.test/callback"] },
    { post_logout_redirect_uris: ["http://external.fixture.test/logout"] },
    { backchannel_logout_uri: "https://external.fixture.test/logout" },
  ]) {
    await expect(
      auth.api.adminUpdateOAuthClient({
        headers: adminHeaders,
        body: { client_id: client.client_id, update },
      })
    ).rejects.toMatchObject({ statusCode: 400 })
  }
  await expect(
    auth.api.updateOAuthClient({
      headers: memberHeaders,
      body: {
        client_id: client.client_id,
        update: { client_name: "Non-admin takeover" },
      },
    })
  ).rejects.toMatchObject({ statusCode: 403 })
  await auth.api.adminUpdateOAuthClient({
    headers: adminHeaders,
    body: {
      client_id: client.client_id,
      update: { redirect_uris: ["http://[::1]:45001/new/callback"] },
    },
  })
  const context = await auth.$context
  expect(
    await context.adapter.findOne({
      model: "oauthClient",
      where: [{ field: "clientId", value: client.client_id }],
    })
  ).toMatchObject({
    redirectUris: ["http://[::1]:45001/new/callback"],
    metadata: { environment: "local" },
  })
})

it("does not open the user registration route as a way around administrative metadata", async () => {
  await expect(
    auth.api.createOAuthClient({
      headers: adminHeaders,
      body: {
        client_name: "No environment metadata",
        redirect_uris: ["http://localhost:62000/callback"],
        token_endpoint_auth_method: "client_secret_basic",
        scope: "openid",
      },
    })
  ).rejects.toMatchObject({ statusCode: 400 })
})
