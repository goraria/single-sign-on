"use client";

import { AuditDatesForm } from "@/components/form/audit-dates";

import { TableLoading } from "@/features/shared/loading";

import { useRef, useState } from "react";
import { endOfDay, startOfDay } from "date-fns";
import { DataTable } from "@gorth-com/primitive/custom/data-table";
import { Badge } from "@gorth-com/primitive/custom/badge";
import { Button } from "@gorth-com/primitive/custom/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@gorth-com/primitive/custom/dropdown";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@gorth-com/primitive/default/dialog";
import { MoreHorizontal } from "@gorth-com/primitive/cores/lucide";
import { NavIdentity } from "@gorth-com/primitive/dashboard/nav-user";
import type { DataTableProps } from "@gorth-com/primitive/utils/interface";
import { useTable } from "@/hooks/use-table";
import { formatDateTime } from "@/utils/formatter";
import { useAuditLogsQuery } from "@/queries/admin";
import type { AdminAuditLog } from "@/utils/interface";
import {
  auditOutcomeOptions,
  auditTargetOptions,
  getAuditLogDetails,
} from "@/utils/renderer";

function AuditLogActions({ log }: { log: AdminAuditLog }) {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button
              ref={triggerRef}
              variant="ghost"
              size="icon"
              aria-label={`Actions for ${log.action}`}
            />
          }
        >
          <MoreHorizontal />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuGroup>
            <DropdownMenuItem onClick={() => setOpen(true)}>
              View
            </DropdownMenuItem>
          </DropdownMenuGroup>
        </DropdownMenuContent>
      </DropdownMenu>
      <DialogContent
        className="max-h-[calc(100dvh-3rem)] overflow-y-auto sm:max-w-2xl"
        finalFocus={triggerRef}
      >
        <DialogHeader>
          <DialogTitle>Audit log details</DialogTitle>
          <DialogDescription className="wrap-anywhere">
            {log.action}
          </DialogDescription>
        </DialogHeader>
        <dl className="grid gap-4 sm:grid-cols-2">
          {getAuditLogDetails(log).map(({ label, value }) => (
            <div key={label} className="flex min-w-0 flex-col gap-1 text-sm">
              <dt className="text-muted-foreground">{label}</dt>
              <dd className="wrap-anywhere">{value ?? "—"}</dd>
            </div>
          ))}
        </dl>
      </DialogContent>
    </Dialog>
  );
}

const columns: DataTableProps<AdminAuditLog>["columns"] = [
  {
    accessorKey: "actorName",
    header: "Actor",
    cell: ({ row }) => (
      <NavIdentity
        user={{
          name: row.original.actorName ?? "Unknown actor",
          email: row.original.actorEmail ?? undefined,
        }}
        description={row.original.actorEmail ?? "—"}
      />
    ),
  },
  {
    accessorKey: "action",
    header: "Action",
    size: 200,
  },
  {
    accessorKey: "resourceType",
    header: "Target",
    cell: ({ row }) => row.original.resourceType ?? "—",
    size: 200,
  },
  {
    accessorKey: "outcome",
    header: "Result",
    cell: ({ row }) => (
      <Badge variant="outline">
        {row.original.phase === "requested"
          ? "Requested"
          : row.original.outcome}
        {row.original.status ? ` (${row.original.status})` : ""}
      </Badge>
    ),
  },
  {
    accessorKey: "createdAt",
    header: "Time",
    cell: ({ row }) => formatDateTime(row.original.createdAt),
    size: 240,
  },
  {
    id: "actions",
    header: () => <span className="sr-only">Actions</span>,
    cell: ({ row }) => <AuditLogActions log={row.original} />,
    enableSorting: false,
    enableHiding: false,
    size: 50,
  },
];

export function AuditLogs() {
  const table = useTable();
  const [outcome, setOutcome] = useState<(string | number | boolean)[]>([]);
  const [resourceType, setResourceType] = useState<
    (string | number | boolean)[]
  >([]);
  const [dates, setDates] = useState<{ from?: string; to?: string }>({});
  const query = useAuditLogsQuery({
    page: table.pagination.pageIndex + 1,
    limit: table.pagination.pageSize,
    search: table.search || undefined,
    outcome:
      outcome.length === 1 ? (outcome[0] as "success" | "failure") : undefined,
    resourceType: resourceType.length ? resourceType.join(",") : undefined,
    ...dates,
  });
  const dateFilters = (
    <AuditDatesForm
      onApply={(value) => {
        setDates({
          from: value.from ? startOfDay(value.from).toISOString() : undefined,
          to: value.to ? endOfDay(value.to).toISOString() : undefined,
        });
        table.resetPage();
      }}
      onReset={() => {
        setDates({});
        table.resetPage();
      }}
    />
  );

  return (
    <div
      className="flex min-w-0 flex-col gap-4
        [&_[data-slot=card-header]]:flex-wrap
        [&_[data-slot=card-header]>div:last-child]:max-w-full
        [&_[data-slot=card-header]>div:last-child]:flex-none
        [&_tr>th:not(:last-child)]:px-6 [&_tr>td:not(:last-child)]:px-6
        [&_tr>th:last-child]:px-1 [&_tr>td:last-child]:px-1
        [&_tr>td:last-child]:text-center"
    >
      {query.error && (
        <p role="alert" className="text-destructive">
          {query.error.message}
        </p>
      )}
      <DataTable
        render={dateFilters}
        columns={columns}
        data={query.data?.items ?? []}
        rowCount={query.data?.total ?? 0}
        pagination={table.pagination}
        onPaginationChange={table.setPagination}
        search={{
          placeholder: "Search actor, action or target...",
          value: table.searchInput,
          onValueChange: table.setSearchInput,
        }}
        filters={[
          {
            id: "outcome",
            title: "Result",
            options: auditOutcomeOptions,
            value: outcome,
            onValueChange: (value) => {
              setOutcome(value);
              table.resetPage();
            },
          },
          {
            id: "resourceType",
            title: "Target",
            options: auditTargetOptions,
            value: resourceType,
            onValueChange: (value) => {
              setResourceType(value);
              table.resetPage();
            },
          },
        ]}
        getRowId={(row) => row.id}
        fluidColumn="actorName"
        enableRowSelection={false}
        loading={query.isLoading || query.isFetching}
        // loading={true}
        loadingMessage={<TableLoading />}
        emptyMessage="No audit events found."
        onReload={() => void query.refetch()}
      />
    </div>
  );
}
