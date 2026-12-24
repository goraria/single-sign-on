import { beforeEach, expect, it, vi } from "vitest"
import { PgDialect } from "drizzle-orm/pg-core"

const state = vi.hoisted(() => ({
  production: true,
  clientId: "configured-sso-client" as string | undefined,
  rows: vi.fn(),
  where: vi.fn(),
}))
vi.mock("server-only", () => ({}))
vi.mock("@/utils/environment", () => ({
  get isProduction() {
    return state.production
  },
  get oauthClientId() {
    return state.clientId
  },
}))
vi.mock("@/lib/auth/server/index", () => ({ authServer: {} }))
vi.mock("@/database", () => ({
  database: {
    select: () => ({
      from: () => {
        const query = {
          innerJoin: () => query,
          where: (condition: unknown) => {
            state.where(condition)
            return state.rows()
          },
        }
        return query
      },
    }),
  },
}))
import { rawGetSsoMediaRegistration } from "@/services/media-registration"

function registration() {
  return {
    clientId: "configured-sso-client",
    environment: null,
    identifier: "https://media.example",
    clientDisabled: false,
    resourceDisabled: false,
    scopes: ["openid", "profile", "email", "sso:read", "sso:write"],
    allowedScopes: ["openid", "profile", "email", "sso:read", "sso:write"],
    dpopRequired: false,
    ttl: null,
    algorithm: null,
    keyId: null,
  }
}
beforeEach(() => {
  state.production = true
  state.clientId = "configured-sso-client"
  state.where.mockClear()
  state.rows.mockReset().mockResolvedValue([registration()])
})

it("discovers a linked Media resource for the configured OAuth client", async () => {
  expect(await rawGetSsoMediaRegistration()).toEqual({
    clientId: "configured-sso-client",
    identifier: "https://media.example",
    ttl: 120,
    algorithm: null,
    keyId: null,
  })
  const query = new PgDialect().sqlToQuery(state.where.mock.calls[0][0])
  expect(query.params).toEqual(["configured-sso-client", "media"])
  expect(query.sql).toContain("\"oauth_binding\".\"client_id\"")
  expect(query.sql).toContain('"oauth_resource"."metadata"')
  expect(query.sql).toContain("->>'serviceKey'")
  expect(query.sql).toContain("? 'serviceKey'")
  expect(query.sql).toContain("->>'application' = 'shared-media-storage'")
})

it("fails before querying when the SSO client is not configured", async () => {
  state.clientId = undefined
  await expect(rawGetSsoMediaRegistration()).rejects.toThrow("sso_media_registration_required")
  expect(state.where).not.toHaveBeenCalled()
})

it("selects the exact environment when one client is linked to both Media origins", async () => {
  const local = { ...registration(), environment: "local", identifier: "http://localhost:5057" }
  const production = { ...registration(), environment: "production" }
  const retiredProduction = {
    ...production,
    identifier: "https://retired-media.example",
    resourceDisabled: true,
  }
  state.rows.mockResolvedValue([local, production, retiredProduction])
  expect((await rawGetSsoMediaRegistration()).identifier).toBe(production.identifier)
  state.production = false
  expect((await rawGetSsoMediaRegistration()).identifier).toBe(local.identifier)
  state.rows.mockResolvedValue([production])
  await expect(rawGetSsoMediaRegistration()).rejects.toThrow("sso_media_registration_required")
})
it.each([{ rows: [] }, { rows: [registration(), registration()] }])(
  "rejects missing or ambiguous registrations (%j)",
  async ({ rows }) => {
    state.rows.mockResolvedValueOnce(rows)
    await expect(rawGetSsoMediaRegistration()).rejects.toThrow(
      "sso_media_registration_required"
    )
  }
)
it.each([
  { clientDisabled: true },
  { clientId: "unexpected-client" },
  { resourceDisabled: true },
  { dpopRequired: true },
  { scopes: ["openid", "profile", "email", "sso:read"] },
  { allowedScopes: ["sso:read"] },
  { allowedScopes: ["sso:read", "sso:write"] },
  { scopes: ["sso:read", "sso:write"] },
])("rejects unusable or unauthorized registry policy (%j)", async (policy) => {
  state.rows.mockResolvedValueOnce([{ ...registration(), ...policy }])
  await expect(rawGetSsoMediaRegistration()).rejects.toThrow(
    "sso_media_registration_required"
  )
})
it.each([
  "http://media.example",
  "http://localhost:7077",
  "ftp://media.example",
  "https://media.example/path",
  "https://media.example/",
  "https://media.example?query=1",
  "https://media.example#fragment",
  "https://user:password@media.example",
  "not-a-url",
])(
  "rejects non-canonical or unsafe resource identifier %s",
  async (identifier) => {
    state.rows.mockResolvedValueOnce([{ ...registration(), identifier }])
    await expect(rawGetSsoMediaRegistration()).rejects.toThrow()
  }
)
it("allows an exact localhost origin only outside production", async () => {
  state.production = false
  state.rows.mockResolvedValueOnce([
    { ...registration(), identifier: "http://localhost:7077" },
  ])
  expect((await rawGetSsoMediaRegistration()).identifier).toBe(
    "http://localhost:7077"
  )
  state.rows.mockResolvedValueOnce([
    { ...registration(), environment: "local", identifier: "http://media.example" },
  ])
  await expect(rawGetSsoMediaRegistration()).rejects.toThrow(
    "invalid_media_resource_identifier"
  )
})
it("honors a shorter token lifetime and signing key policy", async () => {
  state.rows.mockResolvedValueOnce([
    { ...registration(), ttl: 45, algorithm: "ES256", keyId: "registered-key" },
  ])
  expect(await rawGetSsoMediaRegistration()).toMatchObject({
    ttl: 45,
    algorithm: "ES256",
    keyId: "registered-key",
  })
})
it("rejects unsupported signing algorithms and invalid lifetime", async () => {
  state.rows.mockResolvedValueOnce([{ ...registration(), algorithm: "HS256" }])
  await expect(rawGetSsoMediaRegistration()).rejects.toThrow(
    "unsupported_media_signing_policy"
  )
  state.rows.mockResolvedValueOnce([{ ...registration(), ttl: 0 }])
  await expect(rawGetSsoMediaRegistration()).rejects.toThrow(
    "invalid_media_token_lifetime"
  )
})
