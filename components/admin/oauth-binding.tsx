"use client";
import { toast } from "@gorth-com/primitive/custom/toast";
import { Modal } from "@/components/element/modal";
import { useState } from "react";
import Link from "next/link";
import { DataTable } from "@gorth-com/primitive/custom/data-table";
import { Badge } from "@gorth-com/primitive/custom/badge";
import { Button } from "@gorth-com/primitive/custom/button";
import { MoreHorizontal } from "@gorth-com/primitive/cores/lucide";
import type { PaginationState } from "@gorth-com/primitive/cores/tanstack/table";
import type { DataTableProps } from "@gorth-com/primitive/utils/interface";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@gorth-com/primitive/custom/dropdown";
import {
  useOAuthResourcesQuery,
  useOAuthBindingsQuery,
  useChangeOAuthBindingMutation,
} from "@/queries/admin";
import type { OAuthResource } from "@/utils/interface";
import {
  capitalizeFirstLetter,
  getOAuthResourceEnvironment,
} from "@/utils/formatter";
import { oauthAdminPaths } from "@/utils/constant";

export function OAuthBindings({ id }: { id: string }) {
  const [pendingUnlink, setPendingUnlink] = useState<OAuthResource | null>(
    null,
  );
  const [search, setSearch] = useState("");
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 8,
  });
  const resources = useOAuthResourcesQuery({
    page: pagination.pageIndex + 1,
    limit: pagination.pageSize,
    search,
  });
  const links = useOAuthBindingsQuery(id);
  const [change, result] = useChangeOAuthBindingMutation();
  function reportSync(result: { platformSync?: string }) {
    if (result?.platformSync === "pending")
      toast.add({
        type: "warning",
        description: "SSO saved the change. Service access may be stale. Retry Sync bindings on the resource.",
      });
  }
  const linked = (resource: OAuthResource) =>
    links.data?.some(
      (link) => link.resourceIdentifier === resource.identifier,
    ) ?? false;
  const columns: DataTableProps<OAuthResource>["columns"] = [
    {
      accessorKey: "name",
      header: "Resource",
      cell: ({ row }) => (
        <div>
          <p>{row.original.name}</p>
          <p className="text-sm text-muted-foreground break-all">
            {row.original.identifier}
          </p>
        </div>
      ),
    },
    {
      id: "environment",
      header: "Environment",
      size: 120,
      cell: ({ row }) =>
        capitalizeFirstLetter(getOAuthResourceEnvironment(row.original)),
    },
    {
      id: "linked",
      header: "Status",
      size: 120,
      cell: ({ row }) => (
        <Badge variant={linked(row.original) ? "label" : "outline"} intent="success">
          {linked(row.original) ? "Linked" : "Not linked"}
        </Badge>
      ),
    },
    {
      id: "actions",
      header: "",
      size: 50,
      cell: ({ row }) => {
        const resource = row.original,
          active = linked(resource);
        return (
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label={"Resource actions: " + resource.name}
                />
              }
            >
              <MoreHorizontal className="size-4" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuGroup>
                <DropdownMenuItem
                  nativeButton={false}
                  render={
                    <Link
                      href={`${oauthAdminPaths.resource}/edit/${resource.id}`}
                    />
                  }
                >
                  Edit
                </DropdownMenuItem>
                <DropdownMenuItem
                  disabled={
                    !links.data ||
                    result.isLoading ||
                    (!active && resource.disabled)
                  }
                  onClick={() => {
                    if (active) {
                      setPendingUnlink(resource);
                      return;
                    }
                    void change({
                      id,
                      resourceId: resource.id,
                      linked: true,
                    })
                      .unwrap()
                      .then(reportSync)
                      .catch(() => undefined);
                  }}
                >
                  {active ? "Unlink" : "Link"}
                </DropdownMenuItem>
              </DropdownMenuGroup>
            </DropdownMenuContent>
          </DropdownMenu>
        );
      },
    },
  ];
  return (
    <div className="flex flex-col gap-3">
      {pendingUnlink && (
        <Modal
          open
          onOpenChange={(open) => {
            if (!open) setPendingUnlink(null);
          }}
          title="Unlink protected resource?"
          description={`Remove this OAuth client's link to ${pendingUnlink.name}.`}
          variant="alert"
          confirmLabel="Unlink"
          onConfirm={() => {
            void change({ id, resourceId: pendingUnlink.id, linked: false })
              .unwrap()
              .then(reportSync)
              .catch(() => undefined);
          }}
        />
      )}
      <DataTable
        inset
        columns={columns}
        fluidColumn="name"
        data={resources.data?.items ?? []}
        rowCount={resources.data?.total ?? 0}
        nav={{
          name: "Protected resources",
          description:
            "Link only the audiences this client needs. A link does not grant scopes.",
        }}
        pagination={pagination}
        pageSizeOptions={[8, 10, 25, 50, 100]}
        onPaginationChange={setPagination}
        getRowId={(resource) => resource.id}
        search={{
          placeholder: "Search resources...",
          value: search,
          onValueChange: (value) => {
            setSearch(value);
            setPagination((current) => ({ ...current, pageIndex: 0 }));
          },
        }}
        loading={resources.isLoading || links.isLoading}
        onReload={() => {
          void resources.refetch();
          void links.refetch();
        }}
      />
    </div>
  );
}
