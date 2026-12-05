"use client";

import { TableLoading } from "@/features/shared/loading";

import { useMemo, useState } from "react";
import { MoreHorizontal } from "@gorth-com/primitive/cores/lucide";
import { DataTable } from "@gorth-com/primitive/custom/data-table";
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
import { NavIdentity } from "@gorth-com/primitive/dashboard/nav-user";
import { toast } from "@gorth-com/primitive/custom/toast";
import type { DataTableProps } from "@gorth-com/primitive/utils/interface";
import { useTable } from "@/hooks/use-table";
import { formatDateTime } from "@/utils/formatter";
import {
  useAdminSessionsQuery,
  useRevokeAdminSessionMutation,
  useRevokeAdminUserSessionsMutation,
} from "@/queries/admin";
import type { AdminSession } from "@/utils/interface";
import { getSessionDetails } from "@/utils/renderer";

export function AdminSessions() {
  const [selectedSession, setSelectedSession] = useState<AdminSession | null>(
    null,
  );
  const table = useTable();
  const query = useAdminSessionsQuery({
    page: table.pagination.pageIndex + 1,
    limit: table.pagination.pageSize,
    search: table.search || undefined,
  });
  const [revokeSession, sessionMutation] = useRevokeAdminSessionMutation();
  const [revokeUserSessions, userMutation] =
    useRevokeAdminUserSessionsMutation();
  const pending = sessionMutation.isLoading || userMutation.isLoading;
  const error = query.error ?? sessionMutation.error ?? userMutation.error;
  const columns = useMemo<DataTableProps<AdminSession>["columns"]>(
    () => [
      {
        accessorKey: "userName",
        header: "User",
        cell: ({ row }) => (
          <NavIdentity
            user={{
              name: row.original.userName,
              email: row.original.userEmail,
            }}
            description={row.original.userEmail}
          />
        ),
      },
      {
        accessorKey: "ipAddress",
        header: "IP address",
        cell: ({ row }) => row.original.ipAddress ?? "Unknown",
      },
      {
        accessorKey: "userAgent",
        header: "Device",
        cell: ({ row }) => (
          <span className="block max-w-80 break-words whitespace-normal">
            {row.original.userAgent ?? "Unknown"}
          </span>
        ),
        size: 360,
      },
      {
        accessorKey: "expiresAt",
        header: "Expires",
        cell: ({ row }) => formatDateTime(row.original.expiresAt),
        size: 200,
      },
      {
        accessorKey: "updatedAt",
        header: "Updated",
        cell: ({ row }) => formatDateTime(row.original.updatedAt),
        size: 200,
      },
      {
        id: "actions",
        header: "",
        size: 50,
        enableSorting: false,
        enableHiding: false,
        cell: ({ row }) => (
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <Button
                  variant="ghost"
                  size="icon"
                  disabled={pending}
                  aria-label="Session actions"
                />
              }
            >
              <MoreHorizontal />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-auto whitespace-nowrap">
              <DropdownMenuGroup>
                <DropdownMenuItem onClick={() => setSelectedSession(row.original)}>
                  View
                </DropdownMenuItem>
                <DropdownMenuItem
                  variant="destructive"
                  disabled={pending}
                  onClick={async () => {
                    if (
                      !window.confirm(
                        `Revoke this session for ${row.original.userEmail}? If this is your current session, you will be signed out.`,
                      )
                    )
                      return;
                    try {
                      await revokeSession(row.original.id).unwrap();
                      toast.add({
                        type: "success",
                        description: "Session revoked.",
                      });
                    } catch {
                      /* Caller reports errors. */
                    }
                  }}
                >
                  Revoke session
                </DropdownMenuItem>
                <DropdownMenuItem
                  variant="destructive"
                  disabled={pending}
                  onClick={async () => {
                    if (
                      !window.confirm(
                        `Revoke ALL SSO sessions for ${row.original.userEmail}? This includes the current session if this is your account. Offline OAuth grants are not revoked by this action.`,
                      )
                    )
                      return;
                    try {
                      await revokeUserSessions(row.original.userId).unwrap();
                      toast.add({
                        type: "success",
                        description: "All SSO sessions revoked.",
                      });
                    } catch {
                      /* Caller reports errors. */
                    }
                  }}
                >
                  Revoke all user sessions
                </DropdownMenuItem>
              </DropdownMenuGroup>
            </DropdownMenuContent>
          </DropdownMenu>
        ),
      },
    ],
    [pending, revokeSession, revokeUserSessions],
  );

  return (
    <div
      className="flex min-w-0 flex-col gap-4
        [&_tr>th:not(:last-child)]:px-6 [&_tr>td:not(:last-child)]:px-6
        [&_tr>th:last-child]:px-1 [&_tr>td:last-child]:px-1
        [&_tr>td:last-child]:text-center"
    >
      {error && (
        <p role="alert" className="text-destructive">
          {error.message}
        </p>
      )}
      <DataTable
        columns={columns}
        data={query.data?.items ?? []}
        rowCount={query.data?.total ?? 0}
        pagination={table.pagination}
        onPaginationChange={table.setPagination}
        search={{
          placeholder: "Search user, email, IP or device...",
          value: table.searchInput,
          onValueChange: table.setSearchInput,
        }}
        getRowId={(row) => row.id}
        fluidColumn="userName"
        enableRowSelection={false}
        loading={query.isLoading || query.isFetching}
        loadingMessage={<TableLoading />}
        emptyMessage="No sessions found."
        onReload={() => void query.refetch()}
      />
      <Dialog
        open={selectedSession !== null}
        onOpenChange={(open) => {
          if (!open) setSelectedSession(null);
        }}
      >
        <DialogContent className="max-h-[calc(100dvh-3rem)] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Session details</DialogTitle>
            <DialogDescription className="wrap-anywhere">
              {selectedSession?.userEmail}
            </DialogDescription>
          </DialogHeader>
          {selectedSession && (
            <dl className="grid gap-4 sm:grid-cols-2">
              {getSessionDetails(selectedSession).map(({ label, value }) => (
                <div key={label} className="flex min-w-0 flex-col gap-1 text-sm">
                  <dt className="text-muted-foreground">{label}</dt>
                  <dd className="wrap-anywhere">{value ?? "—"}</dd>
                </div>
              ))}
            </dl>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
