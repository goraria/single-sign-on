vi.mock("server-only", () => ({}));
import { beforeEach, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getRouteSession: vi.fn(),
  redirect: vi.fn((path: string): never => {
    throw new Error(`redirect:${path}`);
  }),
}));
vi.mock("server-only", () => ({}));
vi.mock("next/headers", () => ({
  headers: async () => new Headers({ cookie: "session=fixture" }),
}));
vi.mock("next/navigation", () => ({ redirect: mocks.redirect }));
vi.mock("@/services/route", () => ({ rawGetRouteSession: mocks.getRouteSession }));

import { requireAdminPageSession } from "@/layouts/guard";

beforeEach(() => {
  mocks.getRouteSession.mockReset();
  mocks.redirect.mockClear();
});

it.each(["admin", "master"])(
  "allows %s using the existing session reader",
  async (role) => {
    const session = { user: { id: "fixture", role } };
    mocks.getRouteSession.mockResolvedValue(session);
    expect(await requireAdminPageSession()).toBe(session);
    expect(mocks.getRouteSession).toHaveBeenCalledWith("session=fixture");
    expect(mocks.redirect).not.toHaveBeenCalled();
  },
);

it.each(["user", "vice", "unknown"])(
  "rejects %s without granting admin access",
  async (role) => {
    mocks.getRouteSession.mockResolvedValue({ user: { role } });
    await expect(requireAdminPageSession()).rejects.toThrow(
      "redirect:/settings",
    );
  },
);

it("preserves the page-specific forbidden redirect", async () => {
  mocks.getRouteSession.mockResolvedValue({ user: { role: "user" } });
  await expect(
    requireAdminPageSession({ forbidden: "/dashboard" }),
  ).rejects.toThrow("redirect:/dashboard");
});

it("preserves anonymous redirects, including the admin entry's login continuation", async () => {
  mocks.getRouteSession.mockResolvedValue(null);
  await expect(requireAdminPageSession()).rejects.toThrow("redirect:/");
  await expect(
    requireAdminPageSession({
      unauthenticated: "/auth/sign-in?return_to=%2Fadmin",
    }),
  ).rejects.toThrow("redirect:/auth/sign-in?return_to=%2Fadmin");
});
