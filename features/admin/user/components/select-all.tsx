import {
  Subscribe,
  type Table,
} from "@gorth-com/primitive/cores/tanstack/table";

import { Checkbox } from "@gorth-com/primitive/custom/checkbox";
import type { DataTableFeatures } from "@gorth-com/primitive/utils/interface";

import type { AdminUser as UserRow } from "@/utils/interface";

export function SelectAll({
  table,
}: {
  table: Table<DataTableFeatures, UserRow>;
}) {
  return (
    <Subscribe source={table.atoms.rowSelection}>
      {() => (
        <Checkbox
          aria-label="Select all users on this page"
          disabled={!table.getRowModel().rows.length}
          checked={table.getIsAllPageRowsSelected()}
          indeterminate={
            !table.getIsAllPageRowsSelected() &&
            table.getIsSomePageRowsSelected()
          }
          onCheckedChange={(value) => table.toggleAllPageRowsSelected(value)}
        />
      )}
    </Subscribe>
  );
}
