"use client";

import {
  type Dispatch,
  type ReactNode,
  type SetStateAction,
  useRef,
} from "react";

import { move } from "@gorth-com/primitive/cores/dnd-kit/helpers";
import { DragDropProvider } from "@gorth-com/primitive/cores/dnd-kit/react/index";
import { useSortable } from "@gorth-com/primitive/cores/dnd-kit/react/sortable";
import type {
  ReactTable,
  Row,
} from "@gorth-com/primitive/cores/tanstack/table";
import { cn } from "@gorth-com/primitive/cores/cn";
import { GripVertical } from "@gorth-com/primitive/cores/lucide";

import { Button } from "@gorth-com/primitive/custom/button";
import { TableCell, TableRow } from "@gorth-com/primitive/custom/table";
import type { DataTableFeatures } from "@/utils/renderer";

import type { TaskTableRow } from "./kanban-table-columns";

export function KanbanTableDnd({
  order,
  setOrder,
  children,
}: {
  order: string[];
  setOrder: Dispatch<SetStateAction<string[]>>;
  children: ReactNode;
}) {
  const beforeDrag = useRef(order);

  return (
    <DragDropProvider
      onDragStart={() => {
        beforeDrag.current = order;
      }}
      onDragOver={(event) => {
        setOrder((current) => move(current, event));
      }}
      onDragEnd={(event) => {
        if (event.canceled || !event.operation.target) {
          setOrder(beforeDrag.current);
        }
      }}
    >
      {children}
    </DragDropProvider>
  );
}

export function SortableTaskTableRow({
  row,
  table,
  index,
}: {
  row: Row<DataTableFeatures, TaskTableRow>;
  table: ReactTable<DataTableFeatures, TaskTableRow>;
  index: number;
}) {
  const { ref, handleRef, isDragging } = useSortable({
    id: row.id,
    index,
    group: "table-tasks",
    type: "table-task",
    accept: "table-task",
  });

  return (
    <TableRow
      ref={ref}
      className={cn(
        "bg-background hover:bg-muted/40",
        isDragging && "opacity-40",
      )}
    >
      {row.getVisibleCells().map((cell) => (
        <TableCell
          key={cell.id}
          className={cn(
            "border-border/50 h-12 border-r border-b px-6 py-2 last:border-r-0",
            cell.column.id === "drag" && "px-0 text-center",
          )}
        >
          {cell.column.id === "drag" ? (
            <Button
              ref={handleRef}
              variant="ghost"
              size="icon"
              className="text-muted-foreground cursor-grab touch-none active:cursor-grabbing"
              aria-label={`Drag ${row.original.title}`}
            >
              <GripVertical />
            </Button>
          ) : (
            <table.FlexRender cell={cell} />
          )}
        </TableCell>
      ))}
    </TableRow>
  );
}
