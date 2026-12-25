"use client";

import { CollisionPriority } from "@dnd-kit/abstract";
import { useDroppable } from "@gorth-com/primitive/cores/dnd-kit/react/index";
import { useSortable } from "@gorth-com/primitive/cores/dnd-kit/react/sortable";
import { cn } from "@gorth-com/primitive/cores/cn";
import {
  GripVertical,
  MoreVertical,
  Plus,
} from "@gorth-com/primitive/cores/lucide";

import { Button } from "@gorth-com/primitive/custom/button";

import { SortableTaskCard } from "./sortable-task-card";
import type { Column, Task } from "./types";

interface KanbanColumnProps {
  column: Column;
  index: number;
  tasks: Task[];
}

export function KanbanColumn({ column, index, tasks }: KanbanColumnProps) {
  const { ref, handleRef, isDragging, isDropTarget } = useSortable({
    id: `column:${column.id}`,
    index,
    type: "column",
    accept: "column",
    group: "columns",
    data: { type: "column", columnId: column.id },
  });
  const { ref: taskRef, isDropTarget: taskTarget } = useDroppable({
    id: column.id,
    type: "task-container",
    accept: "task",
    collisionPriority: CollisionPriority.Low,
    data: { type: "task-container", columnId: column.id },
  });

  return (
    <section
      ref={ref}
      className={cn(
        "bg-muted/50 flex min-h-0 flex-col rounded-t-xl border transition-colors",
        (isDropTarget || taskTarget) && "bg-muted/70",
        isDragging && "opacity-60",
      )}
    >
      <div className="flex items-start justify-between gap-3 px-4 pt-4 pb-3">
        <div className="min-w-0 space-y-1">
          <div className="flex items-center gap-0.5">
            <Button
              ref={handleRef}
              variant="ghost"
              size="icon"
              className="text-foreground/70 -ml-2 cursor-grab active:cursor-grabbing"
              aria-label={`Drag ${column.title} column`}
            >
              <GripVertical />
            </Button>
            <h2 className="truncate text-base leading-none font-medium">
              {column.title}
            </h2>
          </div>
          <p className="text-muted-foreground text-sm leading-none tabular-nums">
            {tasks.length} {tasks.length === 1 ? "task" : "tasks"}
          </p>
        </div>
        <div className="text-muted-foreground -mr-2 flex items-center gap-0.5">
          <Button
            variant="ghost"
            size="icon"
            aria-label={`Add task to ${column.title}`}
          >
            <Plus />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            aria-label={`${column.title} column actions`}
          >
            <MoreVertical />
          </Button>
        </div>
      </div>

      <div
        ref={taskRef}
        className="[&::-webkit-scrollbar-thumb]:bg-border flex min-h-0 flex-1 scrollbar-thin [scrollbar-color:var(--border)_transparent] flex-col gap-3 overflow-y-auto px-3 pb-3 [&::-webkit-scrollbar]:w-1 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-track]:bg-transparent"
      >
        {tasks.map((task, taskIndex) => (
          <SortableTaskCard
            key={task.id}
            task={task}
            columnId={column.id}
            index={taskIndex}
          />
        ))}
      </div>
    </section>
  );
}
