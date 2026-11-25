import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { Browser, createFixture, fixtureOrigin } from "./fixtures/multi-session"

const state = vi.hoisted(() => ({
  auth: null as ReturnType<typeof createFixture> | null,
  timeout: vi.fn(),
  redirectPolicy: vi.fn(),
  databaseQuery: vi.fn(() => {
    throw new Error("Unexpected application DB access")
  }),
}))

vi.mock("server-only", () => ({}))
vi.mock("@/utils/environment", () => ({
  appUrl: "http://localhost:3300",
  authSecret: "fixture-sso-client-secret",
  isDevelopment: false,
  isProduction: true,
}))
vi.mock("@/database", () => ({ database: { select: state.databaseQuery } }))
vi.mock("@/lib/auth/server/index", async () => {
  const authModule = await (() => ({
    auth: {
      async authorizationMetadata(request: Request) {
        const { oauthProviderAuthServerMetadata } = await import("@better-auth/oauth-provider")
        return oauthProviderAuthServerMetadata(state.auth!)(request)
      },
      async openIdMetadata(request: Request) {
        const { oauthProviderOpenIdConfigMetadata } = await import("@better-auth/oauth-provider")
        return oauthProviderOpenIdConfigMetadata(state.auth!)(request)
      },
      get $context() {
        return state.auth!.$context
      },
      handler: (request: Request) => state.auth!.handler(request),
      get api() {
        return state.auth!.api
      },
    },
  }))()
  return { ...authModule, authServer: authModule.auth }
})
vi.mock("@/models/oauth-client", () => ({
  rawGetOAuthClientOrigins: async () => ["http://localhost:3300"],
}))
vi.mock("@/services/oauth-timeout", () => ({
  rawPrepareOAuthTimeout: state.timeout,
}))
vi.mock("@/services/sso", () => ({
  rawGetOAuthClientRedirectPolicy: state.redirectPolicy,
}))
vi.mock("@/lib/rate-limit/database-store", () => ({
  DatabaseRateLimitStore: class {
    readonly localKeys = false
    init() {}
    async increment() {
      return { totalHits: 1, resetTime: new Date(Date.now() + 60_000) }
    }
    async decrement() {}
    async resetKey() {}
  },
}))

import * as internalApi from "@/app/(api)/internal/[[...route]]/route"
import * as authApi from "@/app/(api)/auth/[[...route]]/route"
import * as discoveryApi from "@/app/(api)/external/[[...route]]/route"
import * as wellKnownApi from "@/app/(api)/.well-known/[...route]/route"
import * as redirectPolicyApi from "@/app/(api)/internal/oauth-client/redirect-policy/route"
import * as healthApi from "@/app/(api)/health/route"
function fetchApi(request: Request) {
  const method = request.method as
    "GET" | "HEAD" | "POST" | "PUT" | "PATCH" | "DELETE" | "OPTIONS"
  const path = new URL(request.url).pathname
  const handler = path.startsWith("/auth/")
    ? authApi[method]
    : internalApi[method]
  return handler
    ? handler(request)
    : Promise.resolve(new Response(null, { status: 405 }))
}

function authRequest(
  path: string,
  body?: Record<string, unknown>,
  cookie = "",
  origin = fixtureOrigin
) {
  const request = new Request(`${fixtureOrigin}/auth/${path}`, {
    method: body ? "POST" : "GET",
    headers: {
      Cookie: cookie,
      Origin: origin,
      "Content-Type": "application/json",
    },
    body: body ? JSON.stringify(body) : undefined,
  })
  return fetchApi(request)
}

beforeEach(() => {
  state.auth = createFixture()
  state.timeout.mockReset()
  state.databaseQuery.mockClear()
  // Native auth and the router must not call an HTTP upstream within this app.
  vi.stubGlobal(
    "fetch",
    vi.fn(() => {
      throw new Error("Unexpected HTTP upstream")
    })
  )
})
afterEach(() => vi.unstubAllGlobals())

describe("Next fullstack Hono boundary", () => {
  it.each(["/external", "/internal"])(
    "keeps the SSO redirect policy protected at %s",
    async (prefix) => {
      const post = prefix === "/internal" ? redirectPolicyApi.POST : discoveryApi.POST
      const input = { url: "https://app.example.test", purpose: "origin" }
      const request = (secret: string) =>
        new Request(`${fixtureOrigin}${prefix}/oauth-client/redirect-policy`, {
          method: "POST",
          headers: {
            Origin: fixtureOrigin,
            "Content-Type": "application/json",
            "X-Gorth-Client-Secret": secret,
          },
          body: JSON.stringify(input),
        })

      state.redirectPolicy.mockClear().mockResolvedValue(true)
      const forbidden = await post(request("invalid"))
      expect(forbidden.status).toBe(403)
      expect(state.redirectPolicy).not.toHaveBeenCalled()

      const allowed = await post(request("fixture-sso-client-secret"))
      expect(allowed.status).toBe(200)
      expect(await allowed.json()).toEqual({ allowed: true })
      expect(state.redirectPolicy).toHaveBeenCalledWith(input)
    }
  )

  it("keeps the dedicated native auth entry and all session cookies", async () => {
    const response = await authApi.POST(
      new Request(`${fixtureOrigin}/auth/sign-up/email`, {
        method: "POST",
        headers: { Origin: fixtureOrigin, "Content-Type": "application/json" },
        body: JSON.stringify({
          name: "Native Entry",
          email: "native-entry@example.test",
          password: "Fixture-password-only-2026!",
        }),
      })
    )
    expect(response.status).toBe(200)
    expect(response.headers.getSetCookie().length).toBeGreaterThanOrEqual(2)
    expect(fetch).not.toHaveBeenCalled()
  })

  it("enforces authentication at the real admin gateway entry without an internal HTTP hop", async () => {
    const response = await internalApi.GET(
      new Request(`${fixtureOrigin}/internal/admin/user`)
    )
    expect(response.status).toBe(401)
    expect(state.databaseQuery).not.toHaveBeenCalled()
    expect(fetch).not.toHaveBeenCalled()
  })

  it("returns a JSON 404 for an unknown internal admin endpoint", async () => {
    const response = await internalApi.GET(
      new Request(`${fixtureOrigin}/internal/admin/unknown/user`)
    )
    expect(response.status).toBe(404)
    expect(await response.json()).toMatchObject({ error: "Not Found" })
  })

  it("returns Allow for unsupported methods on a known HTTP route", async () => {
    const response = await internalApi.DELETE(
      new Request(`${fixtureOrigin}/internal/demo/health`, {
        method: "DELETE",
        headers: { Origin: fixtureOrigin },
      })
    )
    expect(response.status).toBe(405)
    expect(response.headers.get("allow")).toContain("GET")
    expect(state.databaseQuery).not.toHaveBeenCalled()
  })

  it.each(["/health", "/internal/demo/health"])("serves %s without accessing a DB or HTTP upstream", async (path) => {
    const get = path === "/health" ? healthApi.GET : internalApi.GET
    const response = await get(new Request(`${fixtureOrigin}${path}`))
    expect(response.status).toBe(200)
    expect((await response.json()).status).toBe("OK")
    expect(state.databaseQuery).not.toHaveBeenCalled()
    expect(fetch).not.toHaveBeenCalled()
  })

  it("preserves native cookies and reads the session through Hono", async () => {
    const browser = new Browser(state.auth!)
    const response = await authRequest("sign-up/email", {
      name: "Fullstack Account",
      email: "fullstack@example.test",
      password: "Fixture-password-only-2026!",
    })
    expect(response.status).toBe(200)
    const cookies = response.headers.getSetCookie()
    expect(cookies.length).toBeGreaterThanOrEqual(2)
    expect(cookies.some((value) => /HttpOnly/i.test(value))).toBe(true)
    browser.accept(response)
    const session = await authRequest(
      "get-session?disableCookieCache=true",
      undefined,
      browser.cookie
    )
    expect((await session.json()).user.email).toBe("fullstack@example.test")
    expect(fetch).not.toHaveBeenCalled()
  })

  it("keeps Better Auth's origin protection for native endpoints", async () => {
    const browser = new Browser(state.auth!)
    await browser.signup("Fullstack Account", "fullstack@example.test")
    const response = await authRequest(
      "sign-in/email",
      {
        email: "fullstack@example.test",
        password: "Fixture-password-only-2026!",
      },
      browser.cookie,
      "https://untrusted.example.test"
    )
    expect(response.status).toBe(403)
  })

  it("checks admin permissions even when no UI proxy is involved", async () => {
    const response = await fetchApi(new Request(`${fixtureOrigin}/internal/admin/user`))
    expect(response.status).toBe(401)
    expect(state.databaseQuery).not.toHaveBeenCalled()
  })

  it.each([
    "/.well-known/openid-configuration",
    "/auth/.well-known/openid-configuration",
    "/external/discovery/openid-configuration",
  ])("serves OIDC metadata through %s with the same public issuer", async (path) => {
    const get = path.startsWith("/auth/")
      ? authApi.GET
      : path.startsWith("/.well-known/")
        ? wellKnownApi.GET
        : discoveryApi.GET
    const response = await get(
      new Request(`${fixtureOrigin}${path}`)
    )
    expect(response.status).toBe(200)
    const metadata = await response.json()
    expect(metadata.issuer).toBe(`${fixtureOrigin}/auth`)
    expect(metadata.authorization_endpoint).toBe(
      `${fixtureOrigin}/auth/oauth2/authorize`
    )
    expect(fetch).not.toHaveBeenCalled()
  })

  it.each([
    "/.well-known/oauth-authorization-server",
    "/.well-known/oauth-authorization-server/auth",
  ])("serves authorization-server metadata through %s", async (path) => {
    const response = await wellKnownApi.GET(new Request(`${fixtureOrigin}${path}`))
    expect(response.status).toBe(200)
    expect(await response.json()).toMatchObject({
      issuer: `${fixtureOrigin}/auth`,
      token_endpoint: `${fixtureOrigin}/auth/oauth2/token`,
    })
  })

  it("reads the query supplied by the demo page under its internal namespace", async () => {
    const response = await internalApi.GET(
      new Request(`${fixtureOrigin}/internal/demo/query?q=example`)
    )
    expect(response.status).toBe(200)
    expect(await response.json()).toEqual({ query: "example" })
  })

  it("rejects cross-origin timeout requests before using the signed query", async () => {
    const response = await authRequest(
      "oauth-timeout",
      { oauth_query: "untrusted" },
      "",
      "https://untrusted.example.test"
    )
    expect(response.status).toBe(400)
    expect(state.timeout).not.toHaveBeenCalled()
  })

  it("dispatches validated timeout preparation locally", async () => {
    state.timeout.mockResolvedValue({
      url: "https://app.example.test/auth/callback/gorth?error=access_denied",
      expiresAt: Date.now() + 120_000,
    })
    const response = await authRequest("oauth-timeout", {
      oauth_query: "provider-signed-query",
    })
    expect(response.status).toBe(200)
    expect(state.timeout).toHaveBeenCalledWith("provider-signed-query")
    expect(fetch).not.toHaveBeenCalled()
  })
})
