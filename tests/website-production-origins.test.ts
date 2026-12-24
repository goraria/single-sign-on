import { expect, it } from "vitest"
import seeds from "@/database/seeds/oauth-clients.json"

it.each([
  [
    "gorth-browser-website",
    "http://localhost:5503",
    "https://gorth-browser.vercel.app",
  ],
  [
    "gorth-launcher-website",
    "http://localhost:5504",
    "https://gorth-launcher.vercel.app",
  ],
])(
  "separates exact local and production redirects for %s",
  (id, local, production) => {
    for (const [clientId, origin] of [
      [id, production],
      [id + "-local", local],
    ]) {
      const client = seeds.find((entry) => entry.client_id === clientId)
      expect(client?.redirect_uris).toEqual([origin + "/auth/callback/gorth"])
      expect(client?.post_logout_redirect_uris).toEqual([origin])
      expect(client?.backchannel_logout_uri).toBe(
        origin === production ? origin + "/auth/backchannel-logout" : null
      )
      expect(client?.uri).toBe(origin)
      expect(client?.public).toBe(false)
      expect(client?.require_pkce).toBe(true)
      expect(client?.token_endpoint_auth_method).toBe("client_secret_basic")
    }
  }
)

it.each([
  [
    "gorth-video-streaming-platform",
    "https://gorth-video-streaming.vercel.app"
  ],
  [
    "gorth-content-reader-platform",
    "https://gorth-content-reader.vercel.app"
  ],
  [
    "gorth-social-networking-portal",
    "https://gorth-social-networking.vercel.app"
  ],
  [
    "gorth-task-productivity-suite",
    "https://gorth-task-productivity.vercel.app"
  ],
  [
    "gorth-online-marketplace-solution",
    "https://gorth-online-marketplace.vercel.app"
  ],
  [
    "gorth-restaurant-chain-management",
    "https://gorth-restaurant-chain.vercel.app"
  ],
  [
    "gorth-hospitality-group-management",
    "https://gorth-hospitality-group.vercel.app"
  ],
  [
    "gorth-task-productivity-suite-local",
    "http://localhost:3034"
  ]
])("registers %s for its own audience with PKCE", (id, origin) => {
  const client = seeds.find((entry) => entry.client_id === id)
  expect(client).toMatchObject({
    uri: origin, public: false, disabled: origin.startsWith("https:"),
    redirect_uris: [origin + "/auth/callback/gorth"],
    token_endpoint_auth_method: "client_secret_basic",
    require_pkce: true, enable_end_session: true,
    grant_types: ["authorization_code", "refresh_token"],
  })
})
