import { beforeEach, describe, expect, it, vi } from "vitest"
import { oauthClient } from "@/database/schema"
import { onceAsync } from "@/utils/once"
import { oauthScopePublicationSchema } from "@/schemas/oauth-registry"
import { assertOAuthClientEnvironment } from "@/schemas/oauth-client-policy"

const state = vi.hoisted(() => ({
  unbounded: false,
  scopeInUse: false,
  rows: [
    {
      revision: 1,
      scopes: [
        "openid",
        "profile",
        "email",
        "offline_access",
        "storage:sso:credential",
      ],
    },
  ],
  insert: vi.fn(),
  lock: vi.fn(),
}))
vi.mock("server-only", () => ({}))
vi.mock("@/database", () => {
  const tx = {
    execute: state.lock,
    select: (fields?: { used?: unknown }) => {
      let latest = false
      let client = false
      const query = {
        from: (table: unknown) => {
          if (fields?.used) return Promise.resolve([{ used: state.scopeInUse }])
          client = table === oauthClient
          return query
        },
        where: () => query,
        orderBy: () => {
          latest = true
          return query
        },
        limit: () =>
          Object.assign(
            Promise.resolve(
              client
                ? state.unbounded
                  ? [{ id: "unbounded-client" }]
                  : []
                : latest
                  ? state.rows.slice(-1)
                  : state.rows
            ),
            {
              for: async () => state.rows.slice(-1),
            }
          ),
      }
      return query
    },
    insert: () => ({
      values: (row: { revision: number; scopes: string[] }) => ({
        returning: async () => {
          state.insert(row)
          state.rows.push(row)
          return [row]
        },
      }),
    }),
  }
  return {
    database: {
      ...tx,
      transaction: async (fn: (value: typeof tx) => unknown) => fn(tx),
    },
  }
})
import {
  rawAssertSupportedOAuthScopes,
  rawLoadOAuthScopeRevision,
  rawPublishOAuthScopeRevisionManagement,
} from "@/models/oauth-scope-revision"

beforeEach(() => {
  state.unbounded = false
  state.rows = [
    {
      revision: 1,
      scopes: [
        "openid",
        "profile",
        "email",
        "offline_access",
        "storage:sso:credential",
      ],
    },
  ]
  state.insert.mockClear()
  state.scopeInUse = false
  state.lock
    .mockReset()
    .mockImplementation(() => ({ rows: [{ used: state.scopeInUse }] }))
})

it("checks administration scopes against the highest published revision even with gaps", async () => {
  await expect(
    rawAssertSupportedOAuthScopes(["openid", "profile"])
  ).resolves.toBeUndefined()
  await expect(
    rawAssertSupportedOAuthScopes(["new-app:write"])
  ).rejects.toThrow("oauth_scope_not_active")
  state.rows.push({
    revision: 6,
    scopes: [...state.rows[0].scopes, "new-app:write"],
  })
  await expect(rawLoadOAuthScopeRevision()).resolves.toMatchObject({ revision: 6 })
  await expect(rawAssertSupportedOAuthScopes(["new-app:write"])).resolves.toBeUndefined()
})

it("initializes once for concurrent requests and retries failed initialization", async () => {
  const initialize = vi
    .fn()
    .mockRejectedValueOnce(new Error("DB unavailable"))
    .mockResolvedValue({ revision: 1 })
  const get = onceAsync(initialize)
  await expect(get()).rejects.toThrow("DB unavailable")
  const results = await Promise.all([get(), get(), get()])
  expect(initialize).toHaveBeenCalledTimes(2)
  expect(results[0]).toBe(results[2])
})

it("uses the latest published revision and preserves history", async () => {
  const active = await rawLoadOAuthScopeRevision()
  const next = await rawPublishOAuthScopeRevisionManagement(
    { baseRevision: 1, scopes: [...active.scopes, "new-app:read"] },
    "master"
  )
  expect(next.revision).toBe(2)
  expect(state.lock).toHaveBeenCalledOnce()
  expect(state.rows[0].scopes).not.toContain("new-app:read")
  expect((await rawLoadOAuthScopeRevision()).scopes).toContain("new-app:read")
})

it("rejects stale publication, required scope removal and missing revisions without a fallback", async () => {
  await expect(
    rawPublishOAuthScopeRevisionManagement(
      { baseRevision: 2, scopes: state.rows[0].scopes },
      "master"
    )
  ).rejects.toThrow("conflict")
  await expect(
    rawPublishOAuthScopeRevisionManagement({ baseRevision: 1, scopes: ["openid"] }, "master")
  ).rejects.toThrow("oauth_scope_required")
  expect(state.insert).not.toHaveBeenCalled()
  state.rows = []
  await expect(rawLoadOAuthScopeRevision()).rejects.toThrow("not_found")
})

it("removes an unused published scope in a new revision while preserving history", async () => {
  const next = await rawPublishOAuthScopeRevisionManagement(
    {
      baseRevision: 1,
      scopes: state.rows[0].scopes.filter(
        (scope) => scope !== "storage:sso:credential"
      ),
    },
    "master"
  )
  expect(next.revision).toBe(2)
  expect(next.scopes).not.toContain("storage:sso:credential")
  expect(state.rows[0].scopes).toContain("storage:sso:credential")
})

it("rejects removing a scope referenced by a client, resource or grant", async () => {
  state.scopeInUse = true
  await expect(
    rawPublishOAuthScopeRevisionManagement(
      {
        baseRevision: 1,
        scopes: state.rows[0].scopes.filter(
          (scope) => scope !== "storage:sso:credential"
        ),
      },
      "master"
    )
  ).rejects.toThrow("oauth_scope_in_use")
  expect(state.insert).not.toHaveBeenCalled()
})

it.each(["space name", 'quote"name', "back\\slash", "new\nline", ""])(
  "rejects invalid scope syntax %j",
  (scope) => {
    expect(
      oauthScopePublicationSchema.safeParse({
        baseRevision: 1,
        scopes: [...state.rows[0].scopes, scope],
      }).success
    ).toBe(false)
  }
)

describe("separate client environments", () => {
  it("accepts exact localhost callbacks even on a deployed SSO", () => {
    expect(() =>
      assertOAuthClientEnvironment({
        environment: "local",
        redirectUris: ["http://localhost:5503/auth/callback/gorth"],
      })
    ).not.toThrow()
  })
  it("rejects a loopback backchannel logout even for a local client", () => {
    expect(() =>
      assertOAuthClientEnvironment({
        environment: "local",
        redirectUris: ["http://localhost:3031/auth/callback/gorth"],
        backchannelLogoutUri: "http://localhost:3031/auth/sign-out/back-channel",
      })
    ).toThrow("backchannel_logout_requires_public_https")
  })
  it("rejects mixed environments and public clients with machine privileges", () => {
    expect(() =>
      assertOAuthClientEnvironment({
        environment: "production",
        redirectUris: [
          "https://app.example/auth/callback",
          "http://localhost:5503/auth/callback",
        ],
      })
    ).toThrow("environment_mismatch")
    expect(() =>
      assertOAuthClientEnvironment({
        environment: "local",
        redirectUris: ["http://localhost:5503/auth/callback"],
        backchannelLogoutUri: "https://app.example/auth/backchannel-logout",
      })
    ).toThrow("environment_mismatch")
    expect(() =>
      assertOAuthClientEnvironment({
        redirectUris: ["https://app.example/callback"],
        clientCredentialsScopes: ["new-app:read"],
        tokenEndpointAuthMethod: "none",
      })
    ).toThrow("confidential_client")
  })
})

it("does not widen an existing client's unrestricted scope ceiling when publishing", async () => {
  state.unbounded = true
  await expect(
    rawPublishOAuthScopeRevisionManagement(
      { baseRevision: 1, scopes: [...state.rows[0].scopes, "new-app:read"] },
      "master"
    )
  ).rejects.toThrow("scope_ceiling_required")
  expect(state.insert).not.toHaveBeenCalled()
})
