import { DataTableLoading } from "@gorth-com/primitive/custom/data-table";
import type { ReactTable } from "@gorth-com/primitive/cores/tanstack/table";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@gorth-com/primitive/custom/table";
import type { DataTableFeatures } from "@gorth-com/primitive/utils/interface";

import type { AdminUser as UserRow } from "@/utils/interface";

export function UsersTable({
  table,
  loading,
}: {
  loading: boolean;
  table: ReactTable<DataTableFeatures, UserRow>;
}) {
  return (
    <div>
      <Table className="**:data-[slot='table-cell']:px-4 **:data-[slot='table-head']:px-4">
        <TableHeader className="[&_tr]:border-t">
          {table.getHeaderGroups().map((headerGroup) => (
            <TableRow key={headerGroup.id}>
              {headerGroup.headers.map((header) => (
                <TableHead key={header.id} className="py-4 font-normal">
                  {header.isPlaceholder ? null : (
                    <table.FlexRender header={header} />
                  )}
                </TableHead>
              ))}
            </TableRow>
          ))}
        </TableHeader>

        <TableBody aria-busy={loading}>
          {loading ? (
            <DataTableLoading
              rowCount={
                table.getRowModel().rows.length ||
                table.state.pagination.pageSize
              }
              columnCount={table.getVisibleLeafColumns().length}
            />
          ) : table.getRowModel().rows.length ? (
            table.getRowModel().rows.map((row) => (
              <TableRow
                key={row.id}
                className="border-border/60 hover:bg-white/2.5"
                data-state={table.state.rowSelection[row.id] && "selected"}
              >
                {row.getVisibleCells().map((cell) => (
                  <TableCell key={cell.id} className="py-4">
                    <table.FlexRender cell={cell} />
                  </TableCell>
                ))}
              </TableRow>
            ))
          ) : (
            <TableRow>
              <TableCell
                colSpan={table.getVisibleLeafColumns().length}
                className="h-24 text-center"
              >
                No results.
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </div>
  );
}
