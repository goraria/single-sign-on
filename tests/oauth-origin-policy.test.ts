import { beforeEach, expect, it, vi } from "vitest"
import { PgDialect } from "drizzle-orm/pg-core"

const state = vi.hoisted(() => ({ rows: [] as unknown[], query: vi.fn() }))
vi.mock("server-only", () => ({}))
vi.mock("@/database", () => ({
  database: {
    select: () => ({ from: () => ({ where: state.query }) }),
  },
}))
import {
  rawGetOAuthClientOrigins,
  rawIsOAuthClientRedirectAllowed,
} from "@/models/oauth-client"

beforeEach(() => {
  state.rows = [
    {
      disabled: false,
      referenceId: "sso-administration",
      uri: "https://app.test",
      redirectUris: ["https://app.test/callback"],
      postLogoutRedirectUris: ["https://app.test/logout"],
    },
  ]
  state.query.mockReset().mockImplementation(async () => state.rows)
})

it("shares concurrent CORS/trusted-origin lookups only within one request", async () => {
  const request = new Request("https://sso.test/auth/get-session")
  const results = await Promise.all([
    rawGetOAuthClientOrigins(["https://sso.test"], request),
    rawGetOAuthClientOrigins(["https://extra.test"], request),
  ])
  expect(state.query).toHaveBeenCalledTimes(1)
  expect(results).toEqual([
    ["https://sso.test", "https://app.test"],
    ["https://extra.test", "https://app.test"],
  ])
  const condition = new PgDialect().sqlToQuery(state.query.mock.calls[0][0])
  expect(condition.params).toContain("sso-administration")
  expect(condition.sql).toContain("disabled")
  expect(condition.sql).toContain("reference_id")
})

it("observes revocation on the next request and does not trust unmanaged origins", async () => {
  await rawGetOAuthClientOrigins(
    [],
    new Request("https://sso.test/auth/get-session")
  )
  state.rows = [
    {
      disabled: true,
      referenceId: "sso-administration",
      uri: "https://app.test",
      redirectUris: [],
    },
    {
      disabled: false,
      referenceId: "unmanaged",
      uri: "https://other.test",
      redirectUris: [],
    },
  ]
  expect(
    await rawGetOAuthClientOrigins(
      [],
      new Request("https://sso.test/auth/get-session")
    )
  ).toEqual([])
  expect(state.query).toHaveBeenCalledTimes(2)
})

it("retries a failed lookup and preserves registered logout/origin semantics", async () => {
  const request = new Request("https://sso.test/auth/get-session")
  state.query.mockRejectedValueOnce(new Error("DB unavailable"))
  await expect(rawGetOAuthClientOrigins([], request)).rejects.toThrow(
    "DB unavailable"
  )
  expect(await rawGetOAuthClientOrigins([], request)).toEqual(["https://app.test"])
  expect(await rawIsOAuthClientRedirectAllowed("https://app.test", "origin")).toBe(
    true
  )
  expect(
    await rawIsOAuthClientRedirectAllowed("https://app.test/logout", "post_logout")
  ).toBe(true)
  expect(
    await rawIsOAuthClientRedirectAllowed(
      "https://app.test/unregistered",
      "post_logout"
    )
  ).toBe(false)
})
