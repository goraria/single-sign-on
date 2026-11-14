import { expect, it } from "vitest"
import { countVisibleScopes } from "@/utils/client/oauth-scope-layout"
import {
  adminOAuthResourceListQuerySchema,
  adminSsoApplicationListQuerySchema,
} from "@/schemas/admin"

it("fits as many complete scopes as possible while reserving the overflow badge", () => {
  const scopes = [50, 50, 50, 50, 50]
  const counters = [28, 28, 28, 28, 28]
  expect(countVisibleScopes(82, scopes, counters, 4)).toBe(1)
  expect(countVisibleScopes(136, scopes, counters, 4)).toBe(2)
  expect(countVisibleScopes(190, scopes, counters, 4)).toBe(3)
  expect(countVisibleScopes(244, scopes, counters, 4)).toBe(4)
  expect(countVisibleScopes(266, scopes, counters, 4)).toBe(5)
  expect(countVisibleScopes(136, scopes, counters, 4)).toBe(2)
})

it("shows only a counter when the first scope cannot fit and all scopes when no counter is needed", () => {
  expect(countVisibleScopes(100, [300, 40], [28, 28], 4)).toBe(0)
  expect(countVisibleScopes(50, [50], [28], 4)).toBe(1)
  expect(countVisibleScopes(0, [], [], 4)).toBe(0)
  expect(countVisibleScopes(0, [50], [28], 4)).toBe(0)
})

it.each([
  adminOAuthResourceListQuerySchema,
  adminSsoApplicationListQuerySchema,
])(
  "defaults OAuth lists to newest edits while preserving explicit sorting",
  (schema) => {
    expect(schema.parse({})).toMatchObject({
      sortBy: "updatedAt",
      sortOrder: "desc",
    })
    expect(schema.parse({ sortBy: "name", sortOrder: "asc" })).toMatchObject({
      sortBy: "name",
      sortOrder: "asc",
    })
  }
)
