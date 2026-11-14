import { expect, it } from "vitest"
import { getOAuthScopeGroups } from "@/utils/client/oauth-scope-groups"

it.each([
  ["a:b:x", ["a", "b"]],
  ["b:x", ["b"]],
  ["a:b:c:x", ["a", "b", "c"]],
  ["openid", []],
  ["a:a:read", ["a", "a"]],
])("derives group badges from %s", (scope, expected) => {
  expect(getOAuthScopeGroups(scope as string)).toEqual(expected)
})
