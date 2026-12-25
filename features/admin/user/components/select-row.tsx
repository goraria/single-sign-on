import { type Row, Subscribe } from "@gorth-com/primitive/cores/tanstack/table";

import { Checkbox } from "@gorth-com/primitive/custom/checkbox";
import type { DataTableFeatures } from "@gorth-com/primitive/utils/interface";

import type { AdminUser as UserRow } from "@/utils/interface";

export function SelectRow({
  row,
  className,
}: {
  row: Row<DataTableFeatures, UserRow>;
  className?: string;
}) {
  return (
    <Subscribe
      source={row.table.atoms.rowSelection}
      selector={(selection) => Boolean(selection?.[row.id])}
    >
      {(checked) => (
        <Checkbox
          className={className}
          aria-label={`Select ${row.original.name}`}
          checked={checked}
          onCheckedChange={(value) => row.toggleSelected(value)}
        />
      )}
    </Subscribe>
  );
}
