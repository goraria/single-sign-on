import { Hono } from "hono"
import { describe, expect, it, vi } from "vitest"

import { Browser, createFixture } from "./fixtures/multi-session"

const { getSession } = vi.hoisted(() => ({ getSession: vi.fn() }))

vi.mock("server-only", () => ({}))
vi.mock("@/lib/auth/server/index", () => ({
  authServer: { api: { getSession } },
}))

import { requireAuth } from "@/middlewares/auth"
import { middleware } from "@/middlewares/index"

describe("session middleware", () => {
  it.each([
    ["requireAuth", requireAuth],
    ["middleware", middleware],
  ])("%s requires a valid Better Auth session", async (_, guard) => {
    const auth = createFixture()
    const browser = new Browser(auth)
    getSession.mockImplementation(auth.api.getSession)

    const app = new Hono().get("/", guard(), (context) =>
      context.json({ ok: true })
    )

    const anonymous = await app.request("/")
    expect(anonymous.status).toBe(401)
    expect(await anonymous.json()).toEqual({ error: "Unauthorized" })

    await browser.signup(
      "Gorth Middleware",
      "middleware@example.test"
    )
    const headers = { cookie: browser.cookie }
    const signedIn = await app.request("/", { headers })
    expect(signedIn.status).toBe(200)
    expect(await signedIn.json()).toEqual({ ok: true })
    expect(signedIn.headers.has("set-cookie")).toBe(false)

    expect((await browser.request("sign-out", {})).ok).toBe(true)
    const revoked = await app.request("/", { headers })
    expect(revoked.status).toBe(401)
  })
})
