vi.mock("server-only", () => ({}))
import { createHash, randomBytes } from "node:crypto"
import { expect, it, vi } from "vitest"
import { betterAuth } from "better-auth"
import { memoryAdapter } from "better-auth/adapters/memory"
import { jwt } from "better-auth/plugins/jwt"
import { oauthProvider } from "@better-auth/oauth-provider"
import { allowLocalAppRedirect } from "@/utils/formatter"
import { createOAuthClientRegistrationPolicy } from "@/lib/auth/server/client-registration"
import { adminSsoApplicationPayloadSchema } from "@/schemas/admin"

it("requires redirect URIs only for clients using authorization_code", () => {
  const payload = { name: "Commerce worker", responseTypes: [] }
  expect(
    adminSsoApplicationPayloadSchema.parse({
      ...payload,
      grantTypes: ["client_credentials"],
      redirectUris: [],
    }).redirectUris
  ).toEqual([])
  expect(
    adminSsoApplicationPayloadSchema.safeParse({
      ...payload,
      grantTypes: ["authorization_code"],
      redirectUris: [],
    }).success
  ).toBe(false)
})

it.each([
  ["client_secret_basic", "https://unified-app.test/auth/callback/gorth"],
  ["client_secret_basic", "http://localhost:3030/auth/callback/gorth"],
  ["client_secret_basic", "http://localhost:3036/auth/callback/gorth"],
] as const)(
  "keeps code+PKCE, refresh and machine scope ceilings separate on one %s client at %s",
  async (method, redirect) => {
    const logout = new URL("/signed-out?flow=logout", redirect).href
    // Isolated native provider; never imports the cloud DB or app credentials.
    const db: Record<string, unknown[]> = Object.fromEntries(
      [
        "user",
        "account",
        "session",
        "verification",
        "jwks",
        "oauthClient",
        "oauthResource",
        "oauthClientResource",
        "oauthAccessToken",
        "oauthRefreshToken",
        "oauthConsent",
      ].map((name) => [name, []])
    )
    // Each issuer has its own JWKS cache; independent fixtures never share signing keys.
    const origin = `https://${randomBytes(6).toString("hex")}.unified-sso.test`
    const auth = betterAuth({
      baseURL: origin,
      basePath: "/auth",
      secret: randomBytes(48).toString("base64url"),
      database: memoryAdapter(db),
      hooks: {
        before: createOAuthClientRegistrationPolicy({
          getAdministratorRole: async () => "master",
        }),
      },
      emailAndPassword: { enabled: true },
      rateLimit: { enabled: false },
      logger: { disabled: true },
      plugins: [
        jwt(),
        oauthProvider({
          loginPage: "/sign-in",
          consentPage: "/consent",
          scopes: [
            "openid",
            "profile",
            "email",
            "offline_access",
            "chat:read",
            "chat:notification:publish",
          ],
          allowInsecureRedirectUri: allowLocalAppRedirect,
          // Only this isolated test operator has native administration privileges.
          clientReference: async () => "fixture-administration",
          clientPrivileges: async () => true,
        }),
      ],
    })
    const signup = await auth.api.signUpEmail({
      body: {
        name: "Fixture",
        email: "fixture@unified.test",
        password: "fixture-unified-password-12345",
      },
      returnHeaders: true,
    })
    const headers = new Headers({
      cookie: signup.headers
        .getSetCookie()
        .map((c) => c.split(";")[0])
        .join("; "),
    })
    await expect(
      auth.api.adminCreateOAuthClient({
        headers,
        body: {
        client_name: "Post client",
          redirect_uris: ["https://post-client.test/auth/callback/gorth"],
          token_endpoint_auth_method: "client_secret_post",
          scope: "openid",
        },
      })
    ).resolves.toMatchObject({
      token_endpoint_auth_method: "client_secret_post",
      client_secret: expect.any(String),
    })
    await expect(
      auth.api.adminCreateOAuthClient({
        headers,
        body: {
          client_name: "Commerce worker",
          token_endpoint_auth_method: "client_secret_basic",
          grant_types: ["client_credentials"],
          response_types: [],
          require_pkce: false,
          enable_end_session: true,
          scope: "chat:notification:publish",
          client_credentials_scopes: ["chat:notification:publish"],
        },
      })
    ).resolves.toMatchObject({
      grant_types: ["client_credentials"],
      client_credentials_scopes: ["chat:notification:publish"],
    })
    const registered = await auth.api.adminCreateOAuthClient({
      headers,
      body: {
        client_name: "Unified fixture",
        redirect_uris: [redirect],
        post_logout_redirect_uris: [logout],
        enable_end_session: true,
        token_endpoint_auth_method: method,
        require_pkce: true,
        grant_types: [
          "authorization_code",
          "refresh_token",
          "client_credentials",
        ],
        response_types: ["code"],
        skip_consent: true,
        scope:
          "openid profile email offline_access chat:read chat:notification:publish",
        client_credentials_scopes: ["chat:notification:publish"],
        metadata: {
          environment:
            new URL(redirect).protocol === "http:" ? "local" : "production",
        },
      },
    })
    const id = registered.client_id
    const stored = db.oauthClient.find((row) => (row as { clientId: string }).clientId === id) as { disabled: boolean }
    stored.disabled = true
    const rotated = await auth.api.rotateClientSecret({ headers, body: { client_id: id } })
    expect(rotated.client_secret).not.toBe(registered.client_secret)
    const secret = rotated.client_secret!
    const current = db.oauthClient.find((row) => (row as { clientId: string }).clientId === id) as { disabled: boolean }
    expect(current.disabled).toBe(true)
    current.disabled = false
    expect(secret).toBeTruthy()
    const token = async (
      params: Record<string, string>,
      credential = secret
    ) => {
      const body = new URLSearchParams({ client_id: id, ...params })
      const requestHeaders: Record<string, string> = {
        "content-type": "application/x-www-form-urlencoded",
      }
      requestHeaders.authorization =
        "Basic " + Buffer.from(`${id}:${credential}`).toString("base64")
      return auth.handler(
        new Request(origin + "/auth/oauth2/token", {
          method: "POST",
          headers: requestHeaders,
          body,
        })
      )
    }
    const verifier = randomBytes(32).toString("base64url")
    const authorize = async (challenge?: string) =>
      auth.handler(
        new Request(
          origin +
            "/auth/oauth2/authorize?" +
            new URLSearchParams({
              client_id: id,
              redirect_uri: redirect,
              response_type: "code",
              scope: "openid profile email offline_access chat:read",
              state: "fixture-state",
              nonce: "fixture-nonce",
              ...(challenge
                ? { code_challenge: challenge, code_challenge_method: "S256" }
                : {}),
            }),
          { headers }
        )
      )
    const noPkce = await authorize()
    expect(
      noPkce.headers.get("location") ?? (await noPkce.text())
    ).not.toContain("code=")
    const authorized = await authorize(
      createHash("sha256").update(verifier).digest("base64url")
    )
    const location = new URL(authorized.headers.get("location")!)
    expect(location.origin + location.pathname).toBe(redirect)
    const code = location.searchParams.get("code")!
    expect(code).toBeTruthy()
    const exchange = await token({
      grant_type: "authorization_code",
      code,
      redirect_uri: redirect,
      code_verifier: verifier,
    })
    expect(exchange.status).toBe(200)
    const user = await exchange.json()
    expect(user.id_token).toBeTruthy()
    expect(user.refresh_token).toBeTruthy()
    expect(user.scope).not.toContain("chat:notification:publish")
    const refreshed = await token({
      grant_type: "refresh_token",
      refresh_token: user.refresh_token,
    })
    expect(refreshed.status).toBe(200)
    const machine = await token({
      grant_type: "client_credentials",
      scope: "chat:notification:publish",
    })
    expect(machine.status).toBe(200)
    const machineBody = await machine.json()
    expect(machineBody.scope).toBe("chat:notification:publish")
    expect(machineBody.id_token).toBeUndefined()
    expect(machineBody.refresh_token).toBeUndefined()
    expect(
      (
        await token({
          grant_type: "client_credentials",
          scope: "openid chat:read",
        })
      ).status
    ).toBeGreaterThanOrEqual(400)
    expect(
      (
        await token(
          {
            grant_type: "client_credentials",
            scope: "chat:notification:publish",
          },
          "wrong-secret"
        )
      ).status
    ).toBeGreaterThanOrEqual(400)
    // Native logout verifies the signed hint via the issuer's JWKS HTTP endpoint.
    const issuerFetch = vi
      .spyOn(globalThis, "fetch")
      .mockImplementation(async (input, init) => {
        const request = new Request(input, init)
        if (request.url === origin + "/auth/jwks") return auth.handler(request)
        throw new Error("Unexpected fixture network request")
      })
    try {
      for (const target of [logout + "-unregistered", logout]) {
        const ended = await auth.handler(
          new Request(
            origin +
              "/auth/oauth2/end-session?" +
              new URLSearchParams({
                client_id: id,
                id_token_hint: user.id_token,
                post_logout_redirect_uri: target,
              })
          )
        )
        if (target === logout)
          expect(ended.headers.get("location")).toBe(logout)
        else expect(ended.headers.get("location")).not.toBe(target)
      }
    } finally {
      issuerFetch.mockRestore()
    }
  }
)
