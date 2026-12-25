import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it, vi } from "vitest";
import { TableLoading } from "@/components/shared/loading";
import Loading from "@/app/(dashboard)/settings/task/loading";
import { ProgressProvider } from "@gorth-com/primitive/cores/progress/react";
import { DataTable } from "@gorth-com/primitive/custom/data-table";

it("uses an inline infinite spinner while waiting for the task route", () => {
  expect(Loading().type).toBe(TableLoading);
  const loading = TableLoading();
  expect(loading.props.role).toBe("status");
  expect(loading.props.children.props.variant).toBe("infinite");
  expect(loading.props.className).not.toContain("fixed");
});

it.each([0, 3])("renders skeletons for %i existing rows during loading", (count) => {
  const html = renderToStaticMarkup(
    createElement(
      ProgressProvider,
      null,
      createElement(DataTable, {
        columns: [{ accessorKey: "id", header: "Task" }],
        data: Array.from({ length: count }, (_, id) => ({ id })),
        rowCount: count,
        pagination: { pageIndex: 0, pageSize: 10 },
        onPaginationChange: vi.fn(),
        enableRowSelection: false,
        loading: true,
        inset: true,
        emptyMessage: "No tasks found.",
      }),
    ),
  );
  expect(html.match(/data-slot="skeleton"/g)).toHaveLength(count || 10);
  expect(html).toContain('aria-busy="true"');
  expect(html).toContain("pl-6");
  expect(html).toContain("pr-6");
  expect(html).not.toContain("No tasks found.");
  expect(html).not.toContain('repeatCount="indefinite"');
});

it.each([
  "user/index",
  "session/index",
  "audit-log/index",
  "oauth/client/index",
  "oauth/resource/index",
  "oauth/resource/platform-application",
  "oauth/consent/index",
])("uses the default table loading state in %s", (feature) => {
  const source = readFileSync(
    new URL(`../features/admin/${feature}.tsx`, import.meta.url),
    "utf8",
  );
  expect(source).toContain("loading={");
  expect(source).not.toContain("loadingMessage=");
});
