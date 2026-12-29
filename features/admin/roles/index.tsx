"use client";

import { Fragment } from "react";
import {
  AlertTriangle,
  ChevronRight,
  FileUp,
  Search,
} from "@gorth-com/primitive/cores/lucide";
import { Badge } from "@gorth-com/primitive/base/badge";
import { Button } from "@gorth-com/primitive/base/button";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@gorth-com/primitive/base/pagination";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@gorth-com/primitive/base/select";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@gorth-com/primitive/base/tabs";
import { toast } from "@gorth-com/primitive/base/toast";
import {
  Alert,
  AlertAction,
  AlertDescription,
  AlertTitle,
} from "@gorth-com/primitive/base/alert";
import {
  Empty,
  EmptyHeader,
  EmptyTitle,
} from "@gorth-com/primitive/base/empty";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@gorth-com/primitive/base/input-group";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@gorth-com/primitive/base/table";
import { useLocalDataTable } from "@/hooks/use-local-data-table";
import type { Role } from "@/utils/interface";
import { rolesColumns } from "@/components/admin/roles/roles-table/columns";
import { roleGroupOptions, roleStatusOptions } from "@/utils/renderer";

const pageSizes = [12, 24, 48].map((size) => ({
  label: String(size),
  value: String(size),
}));

function previewAction() {
  toast.add({
    type: "info",
    title: "Role preview",
    description: "This dashboard displays sample permissions.",
  });
}

function groupRoleRows<T extends { original: Role }>(rows: T[]) {
  const groups = new Map<string, T[]>();
  for (const row of rows) {
    const group = row.original.group;
    const existing = groups.get(group);
    if (existing) existing.push(row);
    else groups.set(group, [row]);
  }
  return groups;
}

export function RoleManagement({ roles }: { roles: Role[] }) {
  const { table, search, filter } = useLocalDataTable({
    data: roles,
    columns: rolesColumns,
    initialPageSize: 12,
  });
  const roleSearch = search("role", "Search roles...");
  const filters = [
    filter("group", "Type", roleGroupOptions),
    filter(
      "owner",
      "Owner",
      [...new Set(roles.map((role) => role.owner))].map((value) => ({
        label: value,
        value,
      })),
    ),
    filter("status", "Status", roleStatusOptions),
  ];
  const filteredRows = table.getFilteredRowModel().rows;
  const pageRows = table.getRowModel().rows;
  const visibleColumns = table
    .getVisibleLeafColumns()
    .filter((column) => column.id !== "group");
  const groupedRows = groupRoleRows(pageRows);
  const filteredGroups = groupRoleRows(filteredRows);
  const { pageIndex, pageSize } = table.state.pagination;
  const firstRow = pageRows.length ? pageIndex * pageSize + 1 : 0;
  const lastRow = pageRows.length ? firstRow + pageRows.length - 1 : 0;

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-3xl tracking-tight">Roles &amp; Permissions</h1>
          <p className="text-sm text-muted-foreground">
            Role and permission overview for your organization.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button size="default" variant="outline" onClick={previewAction}>
            <FileUp data-icon="inline-start" />
            Import JSON
          </Button>
          <Button size="default" onClick={previewAction}>
            Create role
          </Button>
        </div>
      </div>
      <Tabs defaultValue="roles" className="gap-4">
        <TabsList
          variant="line"
          className="w-full justify-start gap-2 border-b ps-0 *:data-[slot=tabs-trigger]:flex-none"
        >
          <TabsTrigger value="roles">Roles</TabsTrigger>
          <TabsTrigger value="permission-sets">Permission sets</TabsTrigger>
          <TabsTrigger value="access-reviews">Access reviews</TabsTrigger>
        </TabsList>
        <TabsContent value="roles">
          <div className="flex min-w-0 flex-col gap-4">
            <Alert>
              <AlertTriangle />
              <AlertTitle>Role preview</AlertTitle>
              <AlertDescription>
                Sample data for the SSO role dashboard.
              </AlertDescription>
              <AlertAction>
                <Button variant="link" size="default" onClick={previewAction}>
                  Review changes
                  <ChevronRight data-icon="inline-end" />
                </Button>
              </AlertAction>
            </Alert>
            <div className="min-w-0 overflow-hidden rounded-xl border">
              <div className="flex flex-wrap items-center justify-between gap-4 p-4">
                <InputGroup className="w-full sm:w-80">
                  <InputGroupAddon>
                    <Search />
                  </InputGroupAddon>
                  <InputGroupInput
                    aria-label="Search roles"
                    placeholder={roleSearch.placeholder}
                    value={roleSearch.value}
                    onChange={(event) =>
                      roleSearch.onValueChange(event.target.value)
                    }
                  />
                </InputGroup>
                <div className="flex flex-wrap items-center gap-2">
                  {filters.map(
                    ({ id, title, options, value, onValueChange }) => {
                      const items = [
                        { label: "All", value: "" },
                        ...options.map(({ label, value }) => ({
                          label,
                          value: String(value),
                        })),
                      ];
                      return (
                        <Select
                          key={id}
                          items={items}
                          value={String(value[0] ?? "")}
                          onValueChange={(next) =>
                            onValueChange(next ? [next] : [])
                          }
                        >
                          <SelectTrigger size="default" aria-label={title}>
                            <span className="text-muted-foreground">
                              {title}:
                            </span>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectGroup>
                              {items.map((item) => (
                                <SelectItem key={item.value} value={item.value}>
                                  {item.label}
                                </SelectItem>
                              ))}
                            </SelectGroup>
                          </SelectContent>
                        </Select>
                      );
                    },
                  )}
                </div>
              </div>
              <Table className="min-w-[54rem]">
                <TableHeader>
                  {table.getHeaderGroups().map((group) => (
                    <TableRow
                      key={group.id}
                      className="border-y [&>:not(:last-child)]:border-r"
                    >
                      {group.headers
                        .filter((header) => header.column.id !== "group")
                        .map((header) => (
                          <TableHead
                            key={header.id}
                            className="px-4"
                            style={{ width: header.getSize() }}
                          >
                            {header.isPlaceholder ? null : (
                              <table.FlexRender header={header} />
                            )}
                          </TableHead>
                        ))}
                    </TableRow>
                  ))}
                </TableHeader>
                <TableBody>
                  {[...groupedRows].map(([label, rows]) => (
                    <Fragment key={label}>
                      <TableRow className="bg-muted">
                        <TableCell
                          colSpan={visibleColumns.length}
                          className="px-4"
                        >
                          <div className="flex items-center gap-2">
                            {label}
                            <Badge variant="outline">
                              {rows.length} of{" "}
                              {filteredGroups.get(label)?.length}
                            </Badge>
                          </div>
                        </TableCell>
                      </TableRow>
                      {rows.map((row) => (
                        <TableRow
                          key={row.id}
                          className="h-12 [&>:not(:last-child)]:border-r"
                        >
                          {row
                            .getVisibleCells()
                            .filter((cell) => cell.column.id !== "group")
                            .map((cell) => (
                              <TableCell key={cell.id} className="px-4">
                                <table.FlexRender cell={cell} />
                              </TableCell>
                            ))}
                        </TableRow>
                      ))}
                    </Fragment>
                  ))}
                  {!pageRows.length && (
                    <TableRow>
                      <TableCell colSpan={visibleColumns.length}>
                        <Empty>
                          <EmptyHeader>
                            <EmptyTitle>No roles found</EmptyTitle>
                          </EmptyHeader>
                        </Empty>
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
              <div className="flex flex-wrap items-center justify-between gap-3 border-t p-4">
                <p className="text-sm text-muted-foreground" aria-live="polite">
                  Showing {firstRow} to {lastRow} of {filteredRows.length} roles
                </p>
                <Pagination
                  className="mx-0 w-auto"
                  aria-label="Roles pagination"
                >
                  <PaginationContent>
                    <PaginationItem>
                      <PaginationPrevious
                        disabled={!table.getCanPreviousPage()}
                        onClick={() => table.previousPage()}
                      />
                    </PaginationItem>
                    <PaginationItem>
                      <PaginationLink isActive aria-label="Current page">
                        {pageIndex + 1}
                      </PaginationLink>
                    </PaginationItem>
                    <PaginationItem>
                      <PaginationNext
                        disabled={!table.getCanNextPage()}
                        onClick={() => table.nextPage()}
                      />
                    </PaginationItem>
                  </PaginationContent>
                </Pagination>
                <Select
                  items={pageSizes}
                  value={String(pageSize)}
                  onValueChange={(value) => {
                    if (value) table.setPageSize(Number(value));
                  }}
                >
                  <SelectTrigger size="default" aria-label="Rows per page">
                    <span className="text-muted-foreground">Rows per page</span>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent side="top">
                    <SelectGroup>
                      {pageSizes.map(({ label, value }) => (
                        <SelectItem key={value} value={value}>
                          {label}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>
        </TabsContent>
        <TabsContent value="permission-sets">
          <Empty className="border border-dashed">
            <EmptyHeader>
              <EmptyTitle>Permission sets coming soon</EmptyTitle>
            </EmptyHeader>
          </Empty>
        </TabsContent>
        <TabsContent value="access-reviews">
          <Empty className="border border-dashed">
            <EmptyHeader>
              <EmptyTitle>Access reviews coming soon</EmptyTitle>
            </EmptyHeader>
          </Empty>
        </TabsContent>
      </Tabs>
    </div>
  );
}
