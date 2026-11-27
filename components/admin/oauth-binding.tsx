"use client";
import { Modal } from "@/components/element/modal";
import { useState } from "react";
import Link from "next/link";
import { DataTable } from "@gorth-com/primitive/custom/data-table";
import { Badge } from "@gorth-com/primitive/custom/badge";
import { Button } from "@gorth-com/primitive/custom/button";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@gorth-com/primitive/custom/select";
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
import { isLoopbackUrl } from "@/utils/formatter";
import { TextField } from "@/components/admin/oauth-fields";
import { oauthAdminPaths } from "@/utils/constant";

const commerceAccessOptions = [
  { value: "off", label: "Off" },
  { value: "on", label: "On" },
] as const;

export function CommerceAccess({
  id,
  environment,
}: {
  id: string;
  environment: "local" | "production";
}) {
  const resources = useOAuthResourcesQuery({
    page: 1,
    limit: 100,
    application: "commerce",
  });
  const links = useOAuthBindingsQuery(id);
  const [change, result] = useChangeOAuthBindingMutation();
  const candidates = resources.data?.items.filter(({ identifier }) => {
    if (!URL.canParse(identifier)) return false;
    const url = new URL(identifier);
    return (
      url.origin === identifier &&
      isLoopbackUrl(url) === (environment === "local")
    );
  });
  const resource =
    resources.data &&
    candidates?.length === 1 &&
    resources.data.total === resources.data.items.length
      ? candidates[0]
      : undefined;
  const linked = links.data?.some(
    (link) => link.resourceIdentifier === resource?.identifier,
  );
  const ready = Boolean(
    resource && links.data && !links.error && !resources.error,
  );

  return (
    <TextField label="Commerce access" id="commerce-access">
      <Select
        items={commerceAccessOptions}
        value={ready ? (linked ? "on" : "off") : null}
        disabled={
          !ready || result.isLoading || !!(resource?.disabled && !linked)
        }
        onValueChange={(value) => {
          if (
            !ready ||
            !resource ||
            value === null ||
            linked === (value === "on")
          )
            return;
          void change({ id, resourceId: resource.id, linked: value === "on" })
            .unwrap()
            .catch(() => undefined);
        }}
      >
        <SelectTrigger id="commerce-access" className="w-full">
          <SelectValue
            placeholder={
              resources.isLoading || links.isLoading
                ? "Loading…"
                : "Unavailable"
            }
          />
        </SelectTrigger>
        <SelectContent>
          <SelectGroup>
            {commerceAccessOptions.map(({ value, label }) => (
              <SelectItem key={value} value={value}>
                {label}
              </SelectItem>
            ))}
          </SelectGroup>
        </SelectContent>
      </Select>
    </TextField>
  );
}

export function OAuthBindings({ id }: { id: string }) {
  const [pendingUnlink, setPendingUnlink] =
    useState<OAuthResource | null>(null);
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
      id: "linked",
      header: "Status",
      size: 120,
      cell: ({ row }) => (
        <Badge variant={linked(row.original) ? "success" : "outline"}>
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
    <div className="space-y-3 [&_tr>th:first-child]:pl-6 [&_tr>td:first-child]:pl-6 [&_tr>th:last-child]:pr-6 [&_tr>td:last-child]:pr-6">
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
              .catch(() => undefined);
          }}
        />
      )}
      <DataTable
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
