vi.mock("server-only", () => ({}));
import { existsSync } from "node:fs";
import { NextRequest } from "next/server";
import { proxy } from "@/proxy";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { fileURLToPath } from "node:url";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { adminServices, adminSidebar, oauthAdminPaths } from "@/utils/constant";
import { canAccessDashboard, getDashboardPath } from "@/utils/formatter";
import { NavDropdownItem } from "@gorth-com/primitive/dashboard/nav-user";
import { DropdownMenu } from "@gorth-com/primitive/base/dropdown";
import { LayoutDashboard } from "@gorth-com/primitive/cores/lucide";
import { LayoutProvider } from "@gorth-com/primitive/providers/layout";

const mocks = vi.hoisted(() => ({
  getSession: vi.fn(),
  redirect: vi.fn((path: string) => {
    throw new Error(`redirect:${path}`);
  }),
}));
vi.mock("@/services/session", () => ({ rawGetSession: mocks.getSession }));
vi.mock("next/navigation", () => ({ redirect: mocks.redirect }));
vi.mock("@/layouts/dashboard-shell", () => ({ DashboardShell: () => null }));

import { DashboardRedirect as DashboardPage } from "@/features/dashboard/components/redirect";
import { RoleDashboardLayout } from "@/layouts/role-dashboard";
import AdminOverview from "@/features/admin";
import CryptoDashboard from "@/features/admin/crypto";
import HrDashboard from "@/features/admin/hr";
import { RoleManagement } from "@/features/admin/roles";
import { roles } from "@/components/admin/roles/roles-table/data";

beforeEach(() => {
  mocks.getSession.mockReset();
  mocks.redirect.mockClear();
});

describe("server dashboard routing", () => {
  it("preserves the protected path and query in one return_to parameter", async () => {
    const target = "/admin/oauth/client?page=2&search=a%2Bb";
    const response = await proxy(new NextRequest(`https://sso.example${target}`));
    const location = new URL(response.headers.get("location")!);
    expect(location.pathname).toBe("/auth/sign-in");
    expect([...location.searchParams]).toEqual([["return_to", target]]);
  });
  it.each([
    ["user", "/user"],
    ["vice", "/vice"],
    ["admin", "/admin"],
    ["master", "/admin"],
  ])("redirects %s to its static dashboard", async (role, path) => {
    mocks.getSession.mockResolvedValue({ user: { role } });
    expect((await DashboardPage()).props.href).toBe(path);
    expect(mocks.redirect).not.toHaveBeenCalled();
    expect(getDashboardPath(role)).toBe(path);
  });
  it("requires an authenticated session", async () => {
    mocks.getSession.mockResolvedValue(null);
    expect((await DashboardPage()).props.href).toBe(
      "/auth/sign-in?return_to=%2Fdashboard",
    );
  });
  it("never turns an unknown role into an arbitrary redirect or elevated access", () => {
    expect(getDashboardPath("//attacker.example")).toBe("/settings");
    expect(canAccessDashboard("unknown", "admin")).toBe(false);
  });
  for (const role of ["user", "vice", "admin", "master"]) {
    for (const target of ["user", "vice", "admin"] as const) {
      it(`${role} → ${target} uses the verified session and only master bypasses the role match`, async () => {
        mocks.getSession.mockResolvedValue({ user: { role } });
        const allowed = role === "master" || role === target;
        expect(canAccessDashboard(role, target)).toBe(allowed);
        const result = RoleDashboardLayout({ role: target, children: null });
        if (allowed) expect((await result).props.section).toBe(target);
        else
          await expect(result).rejects.toThrow(
            `redirect:${getDashboardPath(role)}`,
          );
      });
    }
  }
});

it("groups OAuth management under admin and replaces static service pages with resource details", () => {
  const root = fileURLToPath(new URL("../", import.meta.url));
  expect(adminServices).toHaveLength(7);
  const oauth = adminSidebar.navSub.find((item) => item.title === "OAuth");
  expect(
    oauth && "items" in oauth
      ? (oauth.items ?? []).map((item) => item.url)
      : [],
  ).toEqual([
    oauthAdminPaths.client,
    oauthAdminPaths.resource,
    oauthAdminPaths.scope,
    oauthAdminPaths.consent,
  ]);
  expect(adminSidebar.navMain.some((item) => item.title === "Services")).toBe(
    false,
  );
  for (const path of ["oauth/client", "oauth/resource"]) {
    for (const suffix of ["", "/create", "/edit/[id]"]) {
      expect(
        existsSync(`${root}app/(dashboard)/admin/${path}${suffix}/page.tsx`),
      ).toBe(true);
    }
  }
  for (const path of ["apps", "apps/create", "apps/edit/[id]", "resources"]) {
    expect(existsSync(`${root}app/(dashboard)/admin/${path}/page.tsx`)).toBe(
      false,
    );
  }
  for (const [path, title] of [
    ["session", "Session"],
    ["default", "Default"],
    ["crypto", "Crypto"],
    ["hr", "HR"],
    ["audit-log", "Audit log"],
  ]) {
    expect(existsSync(`${root}app/(dashboard)/admin/${path}/page.tsx`)).toBe(
      true,
    );
    expect(
      (path === "session" || path === "audit-log" ? adminSidebar.navSub : adminSidebar.navMain).some(
        (item) => item.title === title && item.url === `/admin/${path}`,
      ),
    ).toBe(true);
  }
  expect(
    existsSync(`${root}app/(dashboard)/admin/oauth/consent/page.tsx`),
  ).toBe(true);
  expect(
    oauth && "items" in oauth
      ? (oauth.items ?? []).map((item) => item.title)
      : [],
  ).toEqual(["Client", "Resource", "Scope", "Consent"]);
  for (const path of [
    "users",
    "users/create",
    "users/edit/[id]",
    "users/[id]",
    "sessions",
    "consents",
    "audit-logs",
  ]) {
    expect(existsSync(`${root}app/(dashboard)/admin/${path}/page.tsx`)).toBe(
      false,
    );
  }
  for (const suffix of ["create", "edit/[id]", "[id]"]) {
    expect(
      existsSync(`${root}app/(dashboard)/admin/user/${suffix}/page.tsx`),
    ).toBe(true);
  }
  for (const service of adminServices) {
    expect(
      existsSync(
        `${root}app/(dashboard)/admin/services/${service.slug}/page.tsx`,
      ),
    ).toBe(false);
  }
  expect(existsSync(`${root}app/(dashboard)/setting/page.tsx`)).toBe(false);
  expect(existsSync(`${root}app/(dashboard)/master/page.tsx`)).toBe(false);
  expect(adminSidebar.navMain[0]).toMatchObject({
    title: "Dashboard",
    url: "/admin",
  });
  expect(existsSync(`${root}app/(dashboard)/admin/role/page.tsx`)).toBe(false);
  expect(adminSidebar.navMain.some((item) => item.url === "/admin/role")).toBe(
    false,
  );
  for (const path of [
    "crm",
    "finance",
    "analytics",
    "productivity",
    "ecommerce",
    "academy",
    "logistics",
    "infrastructure",
    "file-manager",
    "patient-monitoring",
  ]) {
    expect(existsSync(`${root}app/(dashboard)/admin/${path}/page.tsx`)).toBe(
      true,
    );
    expect(
      adminSidebar.navMain.some((item) => item.url === `/admin/${path}`),
    ).toBe(true);
  }
});

it("renders the admin dashboard content with its own table and chart", () => {
  const html = renderToStaticMarkup(
    createElement(LayoutProvider, null, createElement(AdminOverview)),
  );
  expect(html).toContain("Total Revenue");
  expect(html).toContain("Total Visitors");
  expect(html).toContain("Drag to reorder");
});

it("renders the role dashboard and preserves the SSO roles", () => {
  const html = renderToStaticMarkup(createElement(RoleManagement, { roles }));
  expect(html).toContain("Roles &amp; Permissions");
  expect(html).toContain("System roles");
  expect(html).toContain("Master");
});

it.each([
  ["Crypto", CryptoDashboard, "Account activity"],
  ["HR", HrDashboard, "Hiring pipeline"],
] as const)(
  "renders the %s dashboard content",
  (_title, Dashboard, section) => {
    expect(
      renderToStaticMarkup(createElement(Dashboard)).toLowerCase(),
    ).toContain(section.toLowerCase());
  },
);

it("makes the whole Dashboard dropdown row a single link", () => {
  const html = renderToStaticMarkup(
    createElement(
      DropdownMenu,
      { open: true },
      createElement(NavDropdownItem, {
        title: "Dashboard",
        link: "/dashboard",
        icon: LayoutDashboard,
      }),
    ),
  );
  expect(html).toMatch(
    /<a[^>]+data-slot="dropdown-menu-item"[^>]+href="\/dashboard"/,
  );
  expect(html.match(/<a\b/g)).toHaveLength(1);
  expect(html).toContain("Dashboard");
});

it("keeps the admin apps in their own ordered sidebar group", () => {
  const paths = [
    "session",
    "audit-log",
    "products",
    "mail",
    "chat",
    "calendar",
    "kanban",
    "tasks",
    "invoice",
    "profile",
    "user",
    "roles",
  ];
  expect(adminSidebar.navSub[0].title).toBe("OAuth");
  expect(adminSidebar.navMain.some((item) => item.title === "OAuth")).toBe(false);
  const links = adminSidebar.navSub.slice(1);
  expect(links.map((item) => item.url)).toEqual(
    paths.map((path) => "/admin/" + path),
  );
  for (const { url } of links) {
    expect(adminSidebar.navMain.some((item) => item.url === url)).toBe(false);
    expect(
      existsSync(
        new URL("../app/(dashboard)" + url + "/page.tsx", import.meta.url),
      ),
    ).toBe(true);
  }
});
