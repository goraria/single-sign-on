"use client";

import * as React from "react";

import {
  type ColumnVisibilityState,
  useTable,
} from "@gorth-com/primitive/cores/tanstack/table";
import {
  Cog,
  Download,
  Grid,
  Plus,
  Rows3,
  Search,
  SlidersHorizontal,
} from "@gorth-com/primitive/cores/lucide";

import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@gorth-com/primitive/custom/card";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@gorth-com/primitive/custom/input-group";
import { Kbd } from "@gorth-com/primitive/custom/kbd";
import { Label } from "@gorth-com/primitive/custom/label";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@gorth-com/primitive/custom/select";
import {
  ToggleGroup,
  ToggleGroupItem,
} from "@gorth-com/primitive/custom/toggle-group";
import { dataTableFeatures } from "@gorth-com/primitive/custom/data-table";

import { SelectAll } from "./components/select-all";

import { UsersGrid } from "./components/users-grid";
import { UsersPagination } from "./components/users-pagination";
import { UsersTable } from "./components/users-table";

import { Skeleton } from "@gorth-com/primitive/custom/skeleton";
import { useCallback, useState } from "react";
import { useTable as usePaging } from "@/hooks/use-table";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { MoreHorizontal } from "@gorth-com/primitive/cores/lucide";
import type { SortingState } from "@gorth-com/primitive/cores/tanstack/table";
import { NavIdentity } from "@gorth-com/primitive/dashboard/nav-user";
import { Button } from "@gorth-com/primitive/custom/button";
import { Checkbox } from "@gorth-com/primitive/custom/checkbox";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuCheckboxItem,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@gorth-com/primitive/custom/dropdown";
import { DataTableColumnHeader } from "@gorth-com/primitive/custom/data-table";
import type { DataTableProps } from "@gorth-com/primitive/utils/interface";
import { useUsersQuery } from "@/queries/admin";
import type { AdminUser } from "@/utils/interface";
import { formatDate } from "@/utils/formatter";
import {
  renderUserRole,
  renderUserStatus,
  userRoles,
  userStates,
} from "@/utils/renderer";

const columns: DataTableProps<AdminUser>["columns"] = [
  {
    id: "select",
    header: ({ table }) => (
      <Checkbox
        checked={table.getIsAllPageRowsSelected()}
        onCheckedChange={(value) =>
          table.toggleAllPageRowsSelected(Boolean(value))
        }
        indeterminate={
          table.getIsSomePageRowsSelected() && !table.getIsAllPageRowsSelected()
        }
        aria-label="Select all"
        className="ml-2 size-4"
      />
    ),
    cell: ({ row }) => (
      <Checkbox
        checked={row.getIsSelected()}
        onCheckedChange={(value) => row.toggleSelected(Boolean(value))}
        aria-label="Select row"
        className="ml-2 size-4"
      />
    ),
    enableSorting: false,
    enableHiding: false,
    size: 50, // 64
  },
  {
    accessorKey: "name",
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="User" />
    ),
    cell: ({ row }) => (
      <NavIdentity
        user={{
          name: row.original.name,
          avatar: row.original.image,
          email: row.original.email,
        }}
      />
    ),
  },
  {
    accessorKey: "role",
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Role" />
    ),
    cell: ({ row }) => renderUserRole(row.original.role),
    filterFn: (row, id, value) => value.includes(row.getValue(id)),
  },
  {
    id: "state",
    accessorFn: (user) =>
      user.banExpires
        ? "banned"
        : user.emailVerified
          ? "verified"
          : "unverified",
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Status" />
    ),
    cell: ({ row }) => renderUserStatus(row.original),
    filterFn: (row, id, value) => value.includes(row.getValue(id)),
  },
  {
    accessorKey: "createdAt",
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Created" />
    ),
    cell: ({ row }) => formatDate(row.original.createdAt),
    size: 120,
  },
  {
    accessorKey: "updatedAt",
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Modified" />
    ),
    cell: ({ row }) => formatDate(row.original.updatedAt),
    size: 120,
  },
  {
    id: "actions",
    cell: ({ row }) => (
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button variant="ghost" size="icon" aria-label="User actions" />
          }
        >
          <MoreHorizontal className="size-4" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuGroup>
            <DropdownMenuItem
              render={<Link href={`/admin/user/${row.original.id}`} />}
            >
              View
            </DropdownMenuItem>
            <DropdownMenuItem
              render={<Link href={`/admin/user/edit/${row.original.id}`} />}
            >
              Edit
            </DropdownMenuItem>
          </DropdownMenuGroup>
        </DropdownMenuContent>
      </DropdownMenu>
    ),
    enableSorting: false,
    enableHiding: false,
    size: 50, // 64
  },
];

export function Users() {
  const router = useRouter();
  const { pagination, setPagination, searchInput, setSearchInput, search } =
    usePaging();
  const [sorting, setSorting] = useState<SortingState>([
    { id: "name", desc: false },
  ]);
  const [states, setStates] = useState<(string | number | boolean)[]>([]);
  const [roles, setRoles] = useState<(string | number | boolean)[]>([]);

  const activeSort = sorting[0];
  const usersQuery = useUsersQuery({
    page: pagination.pageIndex + 1,
    limit: pagination.pageSize,
    search: search || undefined,
    state:
      states.length === 1
        ? (states[0] as "verified" | "unverified" | "banned")
        : undefined,
    role: roles.length === 1 ? (roles[0] as AdminUser["role"]) : undefined,
    sortBy: activeSort?.id as
      | "name"
      | "email"
      | "role"
      | "state"
      | "createdAt"
      | "updatedAt"
      | undefined,
    sortOrder: activeSort?.desc ? "desc" : "asc",
  });
  const data = usersQuery.data?.items ?? [];
  const createUser = useCallback(() => {
    router.push("/admin/user/create");
  }, [router]);
  const [view, setView] = useState("list");
  const [showFilters, setShowFilters] = useState(true);
  const [rowSelection, setRowSelection] = useState({});
  const [columnVisibility, setColumnVisibility] =
    useState<ColumnVisibilityState>({});
  const table = useTable({
    features: dataTableFeatures,
    data,
    columns,
    state: { pagination, sorting, rowSelection, columnVisibility },
    getRowId: (user) => user.id,
    manualPagination: true,
    manualSorting: true,
    manualFiltering: true,
    rowCount: usersQuery.data?.total ?? 0,
    autoResetPageIndex: false,
    onPaginationChange: setPagination,
    onSortingChange: setSorting,
    onRowSelectionChange: setRowSelection,
    onColumnVisibilityChange: setColumnVisibility,
  });
  const selected = table.getSelectedRowModel().rows;
  const selectedCount = selected.length;
  const searchRef = React.useRef<HTMLInputElement>(null);
  React.useEffect(() => {
    function focus(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        searchRef.current?.focus();
      }
    }
    window.addEventListener("keydown", focus);
    return () => window.removeEventListener("keydown", focus);
  }, []);
  function downloadUsers() {
    const records = selectedCount ? selected.map((row) => row.original) : data;
    const csv = [
      ["Name", "Email", "Role", "Created"],
      ...records.map((user) => [
        user.name,
        user.email,
        user.role,
        formatDate(user.createdAt),
      ]),
    ]
      .map((row) =>
        row
          .map(
            (value) =>
              '"' +
              String(value)
                .replace(/^[=+@\-\t\r]/, "'$&")
                .replaceAll('"', '""') +
              '"',
          )
          .join(","),
      )
      .join("\r\n");
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    link.download = "users.csv";
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  }
  return (
    <Card>
      <CardHeader className="border-b has-data-[slot=card-action]:grid-cols-1 md:has-data-[slot=card-action]:grid-cols-[1fr_auto]">
        <CardTitle className="text-xl leading-none">Users</CardTitle>
        <CardDescription className="max-w-sm leading-snug">
          Manage your organization members and their access.
        </CardDescription>
        <CardAction className="col-start-1 row-start-auto flex w-full flex-wrap justify-start gap-2 justify-self-stretch md:col-start-2 md:row-span-2 md:row-start-1 md:w-auto md:flex-nowrap md:justify-end md:justify-self-end">
          <InputGroup className="h-9 w-full md:w-64">
            <InputGroupAddon align="inline-start">
              <Search className="size-3.5" />
            </InputGroupAddon>
            <InputGroupInput
              className="h-9"
              placeholder="Search users..."
              ref={searchRef}
              value={searchInput}
              onChange={(event) => {
                setSearchInput(event.target.value);
                table.setPageIndex(0);
              }}
            />
            <InputGroupAddon align="inline-end">
              <Kbd className="h-4 text-[10px]">⌘K</Kbd>
            </InputGroupAddon>
          </InputGroup>
          <Button
            variant="outline"
            onClick={() => setShowFilters(!showFilters)}
          >
            <SlidersHorizontal /> {showFilters ? "Hide" : "Filters"}
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger render={<Button variant="outline" />}>
              <Cog />
              Customize
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              <DropdownMenuGroup>
                {table
                  .getAllLeafColumns()
                  .filter((col) => col.getCanHide())
                  .map((col) => (
                    <DropdownMenuCheckboxItem
                      key={col.id}
                      checked={col.getIsVisible()}
                      onCheckedChange={(value) => col.toggleVisibility(value)}
                    >
                      {col.id}
                    </DropdownMenuCheckboxItem>
                  ))}
              </DropdownMenuGroup>
            </DropdownMenuContent>
          </DropdownMenu>
          <Button
            variant="outline"
            title="Export selected users or current page"
            disabled={!data.length}
            onClick={downloadUsers}
          >
            <Download /> Export
          </Button>
          <Button onClick={createUser}>
            <Plus /> Add User
          </Button>
        </CardAction>
      </CardHeader>
      <CardContent className="flex flex-col gap-4 px-0">
        {usersQuery.error ? (
          <p role="alert">{usersQuery.error.message}</p>
        ) : null}
        {showFilters ? (
          <div className="flex flex-wrap gap-3 px-4">
            {[
              {
                title: "Role",
                options: userRoles,
                value: roles,
                update: setRoles,
              },
              {
                title: "Status",
                options: userStates,
                value: states,
                update: setStates,
              },
            ].map((filter) => (
              <Select
                key={filter.title}
                items={[{ value: "", label: "All" }, ...filter.options]}
                value={String(filter.value[0] ?? "")}
                onValueChange={(value) => {
                  filter.update(value ? [value] : []);
                  table.setPageIndex(0);
                }}
              >
                <SelectTrigger>
                  <span>{filter.title}</span>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectItem value="">All</SelectItem>
                    {filter.options.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            ))}
            <Button variant="outline" onClick={() => void usersQuery.refetch()}>
              Reload
            </Button>
          </div>
        ) : null}
        <div className="flex items-center justify-between gap-3 px-4">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            {view === "grid" && (
              <Label className="text-muted-foreground hover:text-foreground border-r pr-3 font-normal transition-colors">
                <SelectAll table={table} />
                <span>
                  Select all
                  <span className="hidden sm:inline"> users on this page</span>
                </span>
              </Label>
            )}
            <span
              role="status"
              className="text-muted-foreground data-active:text-foreground text-sm tabular-nums transition-colors"
              data-active={selectedCount > 0 ? "" : undefined}
            >
              {selectedCount} selected
            </span>
          </div>

          <ToggleGroup
            variant="outline"
            size="sm"
            spacing={0}
            value={[view]}
            onValueChange={([value]) => {
              if (value === "list" || value === "grid") setView(value);
            }}
            aria-label="User display options"
          >
            <ToggleGroupItem value="list" aria-label="List view">
              <Rows3 />
            </ToggleGroupItem>
            <ToggleGroupItem value="grid" aria-label="Grid view">
              <Grid />
            </ToggleGroupItem>
          </ToggleGroup>
        </div>

        {view === "grid" && usersQuery.isFetching ? (
          <div className="grid gap-3 px-4">
            {Array.from({ length: pagination.pageSize }, (_, i) => (
              <Skeleton key={i} className="h-14" />
            ))}
          </div>
        ) : view === "grid" ? (
          <UsersGrid table={table} />
        ) : (
          <UsersTable table={table} loading={usersQuery.isFetching} />
        )}
        <UsersPagination table={table} />
      </CardContent>
    </Card>
  );
}
