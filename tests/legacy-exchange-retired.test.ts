import { expect, it, vi } from "vitest"
vi.mock("server-only", () => ({}))
vi.mock("@/database", () => ({ database: {} }))
vi.mock("@/lib/auth/server/index", () => ({ authServer: {} }))
vi.mock("@/utils/environment", () => ({
  appUrl: "https://sso.example.test",
  isDevelopment: false,
  isProduction: true,
}))
vi.mock("@/services/oauth-timeout", () => ({ rawPrepareOAuthTimeout: vi.fn() }))
import { POST as exchange } from "@/app/(api)/auth/exchange/route"
import { GET as issue, POST as postIssue } from "@/app/(api)/auth/issue/route"

it.each([exchange, issue, postIssue])("retires custom code exchange without returning credentials", async (handler) => {
  const response = handler()
  expect(response.status).toBe(410)
  expect(response.headers.get("Cache-Control")).toContain("no-store")
  expect(response.headers.get("Deprecation")).toBe("true")
  expect(response.headers.get("Link")).toContain("/auth/oauth2/authorize")
  const data = await response.json()
  expect(data.error).toBe("legacy_sso_issue_disabled")
  expect(data).not.toHaveProperty("access_token")
  expect(data).not.toHaveProperty("refresh_token")
})
