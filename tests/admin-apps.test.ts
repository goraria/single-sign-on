import { readFileSync } from "node:fs";
import { LayoutProvider } from "@gorth-com/primitive/providers/layout";
import ChatFull from "@/features/admin/chat/full";
import MailFull from "@/features/admin/mail/full";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it, vi } from "vitest";
import { ProgressProvider } from "@gorth-com/primitive/cores/progress/react";
import Products from "@/features/admin/products";
import Mail from "@/features/admin/mail";
import Chat from "@/features/admin/chat";
import Calendar from "@/features/admin/calendar";
import Kanban from "@/features/admin/kanban";
import Tasks from "@/features/admin/tasks";
import Invoice from "@/features/admin/invoice";
import Profile from "@/features/admin/profile";
import { Users } from "@/features/admin/user";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
  usePathname: () => "/admin/user",
}));
vi.mock("@/queries/admin", () => ({
  useUsersQuery: () => ({
    data: {
      total: 1,
      items: [
        {
          id: "test-account",
          name: "SSO Test",
          email: "account@example.com",
          role: "user",
          emailVerified: true,
          createdAt: "2026-05-01",
          updatedAt: "2026-05-01",
        },
      ],
    },
  }),
}));

it.each([
  [ChatFull, "Studio Chat"],
  [MailFull, "New email"],
  [Products, "Manage your catalog"],
  [Mail, "/admin/mail/full"],
  [Chat, "/admin/chat/full"],
  [Calendar, "Add event"],
  [Kanban, "Ideas"],
  [Tasks, "Welcome back"],
  [Invoice, "Create New Invoice"],
  [Profile, "Profile details"],
  [Users, "account@example.com"],
] as const)("renders admin content %#", (Page, expected) => {
  const html = renderToStaticMarkup(
    createElement(
      ProgressProvider,
      null,
      createElement(LayoutProvider, null, createElement(Page)),
    ),
  );
  expect(html).toContain(expected);
});

it.each(["mail", "chat"])("guards the standalone %s screen", (name) => {
  const source = readFileSync(
    new URL(`../app/(standalone)/admin/${name}/full/page.tsx`, import.meta.url),
    "utf8",
  );
  expect(source).toContain("await requireAdminPageSession()");
});
