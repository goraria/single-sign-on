import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { ManagementOverview } from "@/components/admin/management-overview";
import { getScopeStatistics } from "@/utils/renderer";

it("uses the full filtered event count for percentages and keeps actors distinct", () => {
  const html = renderToStaticMarkup(
    createElement(ManagementOverview<"audit">, {
      section: "audit",
      loading: false,
      data: { total: 1200, successful: 1050, failed: 150, actors: 48 },
    }),
  );
  expect(html).toContain("1,200");
  expect(html).toContain("87.5%");
  expect(html).toContain("12.5%");
  expect(html).toContain(">48<");
  expect(html.match(/%<\/span>/g)).toHaveLength(2);
});

it("distinguishes an empty result from pending and unavailable statistics", () => {
  const render = (loading: boolean, empty = false) =>
    renderToStaticMarkup(
      createElement(ManagementOverview<"session">, {
        section: "session",
        loading,
        data: empty ? { total: 0, active: 0, users: 0, expiring: 0 } : undefined,
      }),
    );
  expect(render(true).match(/data-slot="skeleton"/g)).toHaveLength(4);
  expect(render(false)).toContain("Unavailable");
  const empty = render(false, true);
  expect(empty.match(/>0</g)).toHaveLength(4);
  expect(empty).not.toMatch(/NaN|Infinity|%<\/span>/);
});

it("counts permission suffixes without treating identity scopes as read access", () => {
  expect(getScopeStatistics(["openid", "profile", "chat:read", "service:sso:write", "read:all"]))
    .toEqual({ total: 5, read: 1, write: 1, other: 3 });
});
