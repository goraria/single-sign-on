"use client";

import { ManagementOverview } from "@/components/admin/management-overview";
import { Modal } from "@/components/element/modal";
import { useCallback, useMemo, useState } from "react";
import { useTable } from "@/hooks/use-table";
import { useRouter } from "next/navigation";
import { Link as LinkIcon, MoreHorizontal } from "@gorth-com/primitive/cores/lucide";
import {
  DataTable,
  DataTableColumnHeader,
} from "@gorth-com/primitive/base/data-table";
import type { DataTableProps } from "@gorth-com/primitive/utils/interface";
import type { SortingState } from "@gorth-com/primitive/cores/tanstack/table";
import { NavIdentity } from "@gorth-com/primitive/dashboard/nav-user";
import { Button } from "@gorth-com/primitive/base/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@gorth-com/primitive/base/tooltip";
import { isAbsoluteHttpUrl } from "@gorth-com/structure/utils/formatter";
import { Checkbox } from "@gorth-com/primitive/base/checkbox";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@gorth-com/primitive/base/dropdown";
import {
  useDeleteSsoApplicationMutation,
  useSsoApplicationsQuery,
} from "@/queries/admin";
import type { SsoApplication } from "@/utils/interface";
import { formatDate } from "@/utils/formatter";
import { applicationStates, renderApplicationStatus } from "@/utils/renderer";
import { oauthAdminPaths } from "@/utils/constant";
import { OAuthClientDetails } from "@/components/admin/oauth-details";

export function Applications() {
  const router = useRouter();
  const [selectedApplication, setSelectedApplication] =
    useState<SsoApplication | null>(null);
  const [pendingDeletion, setPendingDeletion] =
    useState<SsoApplication | null>(null);
  const createApplication = useCallback(() => {
    router.push(`${oauthAdminPaths.client}/create`);
  }, [router]);
  const downloadApplications = useCallback(() => undefined, []);
  const { pagination, setPagination, searchInput, setSearchInput, search } =
    useTable();
  const [sorting, setSorting] = useState<SortingState>([
    { id: "updatedAt", desc: true },
  ]);
  const [status, setStatus] = useState<(string | number | boolean)[]>([]);

  const activeSort = sorting[0];
  const applicationsQuery = useSsoApplicationsQuery({
    page: pagination.pageIndex + 1,
    limit: pagination.pageSize,
    search: search || undefined,
    status:
      status.length === 1 ? (status[0] as "enabled" | "disabled") : undefined,
    sortBy: activeSort?.id as
      "name" | "clientId" | "homepageUrl" | "state" | "updatedAt" | undefined,
    sortOrder: activeSort ? (activeSort.desc ? "desc" : "asc") : undefined,
  });
  const [deleteApplication, deleteResult] = useDeleteSsoApplicationMutation();
  const applications = applicationsQuery.data?.items ?? [];

  const remove = useCallback(
    async (application: SsoApplication) => {
      try {
        await deleteApplication(application.id).unwrap();
      } catch {
        // Caller exposes the normalized error through the mutation result.
      }
    },
    [deleteApplication],
  );

  const columns = useMemo<DataTableProps<SsoApplication>["columns"]>(
    () => [
      {
        id: "select",
        header: ({ table }) => (
          <Checkbox
            checked={
              table.getIsAllPageRowsSelected() ||
              table.getIsSomePageRowsSelected()
            }
            onCheckedChange={(value) =>
              table.toggleAllPageRowsSelected(Boolean(value))
            }
            aria-label="Select all"
          />
        ),
        cell: ({ row }) => (
          <Checkbox
            checked={row.getIsSelected()}
            onCheckedChange={(value) => row.toggleSelected(Boolean(value))}
            aria-label="Select row"
          />
        ),
        enableSorting: false,
        enableHiding: false,
        size: 50, // 64
      },
      {
        accessorKey: "name",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Name" />
        ),
        cell: ({ row }) => (
          <NavIdentity
            user={{ name: row.original.name, avatar: row.original.icon }}
            description={row.original.clientId}
            href={`${oauthAdminPaths.client}/edit/${row.original.id}`}
          />
        ),
      },
      {
        accessorKey: "homepageUrl",
        header: "Homepage",
        cell: ({ row }) => {
          const url = row.original.homepageUrl;
          if (!url || !isAbsoluteHttpUrl(url)) return "—";

          return (
            <Tooltip>
              <TooltipTrigger
                render={
                  <Button
                    variant="outline"
                    size="default"
                    nativeButton={false}
                    render={<a href={url} target="_blank" rel="noopener noreferrer" />}
                    aria-label={`Open ${row.original.name} homepage in a new tab`}
                  />
                }
              >
                <LinkIcon data-icon="inline-start" aria-hidden="true" />
                Link
              </TooltipTrigger>
              <TooltipContent align="start" side="top" className="max-w-xs wrap-anywhere">
                {url}
              </TooltipContent>
            </Tooltip>
          );
        },
        size: 200,
      },
      {
        id: "state",
        accessorFn: (application) =>
          application.disabled ? "disabled" : "enabled",
        header: ({ column }) => (
          <div className="flex items-center justify-center">
            <DataTableColumnHeader column={column} title="Status" />
          </div>
        ),
        cell: ({ row }) => (
          <div className="flex items-center justify-center">
            {renderApplicationStatus(row.original.disabled)}
          </div>
        ),
        filterFn: (row, id, value) => value.includes(row.getValue(id)),
        size: 120,
      },
      {
        accessorKey: "updatedAt",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Updated" />
        ),
        cell: ({ row }) => (
          <div className="flex items-center justify-center">
            {formatDate(row.original.updatedAt)}
          </div>
        ),
        size: 120,
      },
      {
        id: "actions",
        cell: ({ row }) => (
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`Actions for ${row.original.name}`}
                />
              }
            >
              <MoreHorizontal className="size-4" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem
                onClick={() => setSelectedApplication(row.original)}
              >
                Show
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() =>
                  router.push(
                    `${oauthAdminPaths.client}/edit/${row.original.id}`,
                  )
                }
              >
                Edit
              </DropdownMenuItem>
              <DropdownMenuItem
                disabled={deleteResult.isLoading}
                onClick={() => setPendingDeletion(row.original)}
                className="text-destructive"
              >
                Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        ),
        enableSorting: false,
        enableHiding: false,
        size: 50, // 64
      },
    ],
    [router, deleteResult.isLoading],
  );

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4 sm:gap-6">
      {pendingDeletion && (
        <Modal
          open
          onOpenChange={(open) => {
            if (!open) setPendingDeletion(null);
          }}
          title="Delete OAuth client?"
          description={`Delete ${pendingDeletion.name}? Existing grants will be revoked.`}
          variant="alert"
          confirmLabel="Delete"
          onConfirm={() => void remove(pendingDeletion)}
        />
      )}
      <ManagementOverview
        section="client"
        data={applicationsQuery.data}
        loading={applicationsQuery.isLoading}
      />
      <DataTable inset
        columns={columns}
        data={applications}
        rowCount={applicationsQuery.data?.total ?? 0}
        pagination={pagination}
        onPaginationChange={setPagination}
        sorting={sorting}
        onSortingChange={setSorting}
        search={{
          placeholder: "Filter applications...",
          value: searchInput,
          onValueChange: setSearchInput,
        }}
        filters={[
          {
            id: "state",
            title: "Status",
            options: [...applicationStates],
            value: status,
            onValueChange: setStatus,
          },
        ]}
        fluidColumn="name"
        getRowId={(application) => application.id}
        loading={applicationsQuery.isLoading || applicationsQuery.isFetching}
        emptyMessage="No results."
        onReload={() => void applicationsQuery.refetch()}
        onDownload={downloadApplications}
        onCreate={createApplication}
      />
      <OAuthClientDetails
        application={selectedApplication}
        onClose={() => setSelectedApplication(null)}
      />
    </div>
  );
}
