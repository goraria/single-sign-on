import { expect, it } from "vitest"
import { allowLocalAppRedirect } from "@/utils/formatter"

it("permits HTTP loopback transports without app, path or port conventions", () => {
  for (const host of ["localhost", "127.0.0.1", "127.12.34.56", "[::1]"]) {
    for (const port of [80, 3037, 5503, 62000]) {
      expect(
        allowLocalAppRedirect(
          new URL(`http://${host}:${port}/callback?flow=login`)
        )
      ).toBe(true)
      expect(
        allowLocalAppRedirect(new URL(`http://${host}:${port}/logout`))
      ).toBe(true)
    }
  }
})
it.each([
  "http://localhost:3030/auth/callback/gorth#secret",
  "http://user@localhost:3030/",
  "http://localhost/callback#",
  "http://localhost/callback/*",
  "http://192.168.1.1:3030/",
  "http://0.0.0.0:3030/",
  "http://[::ffff:127.0.0.1]:3030/",
  "http://[::]:3030/",
  "http://localhost.evil.test:3030/",
  "http://localhost.:3030/",
  "http://my.localhost:3030/",
  "http://128.0.0.1:3030/",
  "https://localhost:3030/",
  "http://app.example:3030/",
])("does not exempt an unapproved redirect: %s", (uri) => {
  expect(allowLocalAppRedirect(new URL(uri))).toBe(false)
})
