import { randomBytes, randomUUID } from "node:crypto"
import { expect, it } from "vitest"
import { betterAuth } from "better-auth"
import { memoryAdapter } from "better-auth/adapters/memory"
import { jwt } from "better-auth/plugins/jwt"
import { oauthProvider } from "@better-auth/oauth-provider"
import { allowLocalAppRedirect } from "@/utils/formatter"

const issuer = "https://sso-redirect.fixture.test"
const local = "http://localhost:3030/auth/callback/gorth"
const production = "https://chat.fixture.test/auth/callback/gorth"
function fixture() {
  const db: Record<string, unknown[]> = {
    user: [],
    session: [],
    account: [],
    verification: [],
    jwks: [],
    oauthClientResource: [],
    oauthResource: [],
    oauthClient: [
      ["chat-production", production],
      ["chat-local", local],
      ["browser-local", "http://localhost:5503/auth/callback/gorth"],
      ["launcher-local", "http://localhost:5504/auth/callback/gorth"],
      [
        "random-registered-id",
        "http://127.12.34.56:62000/custom/callback?flow=login",
      ],
      ["ipv6-registration", "http://[::1]:45001/callback"],
    ].map(([clientId, redirect]) => ({
      id: randomUUID(),
      clientId,
      redirectUris: [redirect],
      scopes: ["openid"],
      public: true,
      disabled: false,
      requirePKCE: true,
      tokenEndpointAuthMethod: "none",
      grantTypes: ["authorization_code"],
      responseTypes: ["code"],
      applicationType: "web",
      createdAt: new Date(),
      updatedAt: new Date(),
    })),
  }
  return betterAuth({
    baseURL: issuer,
    basePath: "/auth",
    secret: randomBytes(48).toString("base64url"),
    database: memoryAdapter(db),
    plugins: [
      jwt(),
      oauthProvider({
        loginPage: "/auth/sign-in",
        consentPage: "/auth/consent",
        scopes: ["openid"],
        allowInsecureRedirectUri: allowLocalAppRedirect,
      }),
    ],
    logger: { disabled: true },
    rateLimit: { enabled: false },
  })
}
it.each([
  ["chat-production", local, "invalid_redirect"],
  ["chat-local", local, null],
  ["browser-local", "http://localhost:5503/auth/callback/gorth", null],
  ["launcher-local", "http://localhost:5504/auth/callback/gorth", null],
  [
    "browser-local",
    "http://localhost:5504/auth/callback/gorth",
    "invalid_redirect",
  ],
  [
    "random-registered-id",
    "http://127.12.34.56:62000/custom/callback?flow=login",
    null,
  ],
  [
    "random-registered-id",
    "http://127.12.34.56:62001/custom/callback?flow=login",
    "invalid_redirect",
  ],
  [
    "random-registered-id",
    "http://127.12.34.56:62000/custom/callback?flow=other",
    "invalid_redirect",
  ],
  [
    "random-registered-id",
    "http://127.12.34.56:62000/custom/other?flow=login",
    "invalid_redirect",
  ],
  ["ipv6-registration", "http://[::1]:45001/callback", null],
  ["ipv6-registration", "http://[::1]:45002/callback", "invalid_redirect"],
  ["unknown-client", local, "invalid_client"],
  ["chat-production", production, null],
  ["chat-local", "https://attacker.fixture.test/callback", "invalid_redirect"],
])(
  "native OAuth redirect validation: %s + %s",
  async (clientId, redirectUri, error) => {
    const url = new URL("/auth/oauth2/authorize", issuer)
    url.search = new URLSearchParams({
      client_id: clientId,
      redirect_uri: redirectUri,
      response_type: "code",
      scope: "openid",
      state: randomUUID(),
      nonce: randomUUID(),
      code_challenge: "A".repeat(43),
      code_challenge_method: "S256",
    }).toString()
    const response = await fixture().handler(new Request(url))
    const body = response.headers.get("location") ? null : await response.json()
    const destination = new URL(
      response.headers.get("location") ?? body.url,
      issuer
    )
    expect(destination.searchParams.get("error")).toBe(error)
    expect(destination.pathname).toBe(error ? "/auth/error" : "/auth/sign-in")
  }
)
