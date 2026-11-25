import { expect, it } from "vitest";
import { getPageNumbers, isAdminRole } from "@/utils/formatter";
import { isExternalRedirect } from "@/utils/oauth";

it.each([
  [1, 0, []],
  [1, 1, [1]],
  [2, 3, [1, 2, 3]],
  [1, 8, [1, 2, 3]],
  [2, 8, [1, 2, 3]],
  [4, 8, [3, 4, 5]],
  [7, 8, [6, 7, 8]],
  [8, 8, [6, 7, 8]],
] as const)(
  "keeps pagination bounded at page %s of %s",
  (page, count, expected) => {
    expect(getPageNumbers(page, count)).toEqual(expected);
  },
);

it.each([
  ["https://example.com/callback", true],
  ["http://localhost:3030", true],
  ["ftp://example.com", false],
  ["/settings", false],
  ["//example.com", false],
  [null, false],
] as const)(
  "recognizes HTTP redirects without treating them as authorized: %s",
  (url, expected) => {
    expect(isExternalRedirect(url)).toBe(expected);
  },
);

it.each([
  ["admin", true],
  ["master", true],
  ["user", false],
  ["vice", false],
  ["owner", false],
  [undefined, false],
] as const)(
  "keeps the SSO administrator role boundary for %s",
  (role, expected) => {
    expect(isAdminRole(role)).toBe(expected);
  },
);
