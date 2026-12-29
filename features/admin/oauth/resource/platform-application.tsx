"use client";

import { useCallback, useRef, useState } from "react";
import {
  DragDropProvider,
  useDraggable,
  useDroppable,
} from "@gorth-com/primitive/cores/dnd-kit/react/index";
import { GripVertical, RotateCw } from "@gorth-com/primitive/cores/lucide";
import { useQueryClient } from "@gorth-com/primitive/cores/tanstack/query";
import { Button } from "@gorth-com/primitive/base/button";
import { DataTable } from "@gorth-com/primitive/base/data-table";
import { toast } from "@gorth-com/primitive/base/toast";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@gorth-com/primitive/base/card";
import {
  Empty,
  EmptyContent,
  EmptyHeader,
  EmptyTitle,
} from "@gorth-com/primitive/base/empty";
import { Switch } from "@gorth-com/primitive/base/switch";
import { normalizeFetcherError } from "@gorth-com/primitive/utils/fetcher";
import type { DataTableProps } from "@gorth-com/primitive/utils/interface";
import {
  platformApplicationsQueryKey,
  usePlatformApplications,
  useUpdatePlatformApplications,
} from "@/queries/platform-application";
import type {
  PlatformApplication,
  PlatformApplicationChange,
} from "@/utils/interface";
import { getPlatformApplicationReadError } from "@/utils/renderer";

function ApplicationDragHandle({
  application,
  disabled,
}: {
  application: PlatformApplication;
  disabled: boolean;
}) {
  const options = { id: application.id, disabled };
  const { ref: setSource, handleRef } = useDraggable(options);
  const { ref: setTarget, isDropTarget } = useDroppable(options);
  const connectHandle = useCallback(
    (button: HTMLButtonElement | null) => {
      const row = button?.closest("tr") ?? null;
      setSource(row);
      handleRef(button);
      setTarget(row);
    },
    [setSource, handleRef, setTarget],
  );

  return (
    <Button
      ref={connectHandle}
      type="button"
      size="icon"
      variant={isDropTarget ? "secondary" : "ghost"}
      className="touch-none cursor-grab active:cursor-grabbing"
      disabled={disabled}
      aria-label={`Reorder ${application.clientId}`}
    >
      <GripVertical aria-hidden="true" />
    </Button>
  );
}

export function PlatformApplicationsTable({ resourceId }: { resourceId: string }) {
  const cache = useQueryClient();
  const applications = usePlatformApplications(resourceId);
  const [update, mutation] = useUpdatePlatformApplications();
  const [optimistic, setOptimistic] = useState<PlatformApplication[] | null>(null);
  const pending = useRef(false);
  const rows = optimistic ?? applications.data?.items ?? [];
  const changing = mutation.isPending || optimistic !== null;
  const disabled = changing || applications.isFetching;

  async function save(
    change: PlatformApplicationChange,
    next: PlatformApplication[],
  ) {
    if (pending.current) return;
    pending.current = true;
    setOptimistic(next);
    const queryKey = platformApplicationsQueryKey(resourceId);
    try {
      await cache.cancelQueries({ queryKey, exact: true });
      const result = await update({ resourceId, change }).unwrap();
      cache.setQueryData(queryKey, result);
      if ("sync" in change)
        toast.add({ type: "success", description: "Bindings synced. Review new applications before enabling access." });
    } catch (error) {
      const failure = normalizeFetcherError(error);
      toast.add({
        type: "error",
        description:
          failure.status === 409
            ? "Applications changed. Review the updated list and try again."
            : "Unable to save platform applications.",
      });
      await applications.refetch();
    } finally {
      pending.current = false;
      setOptimistic(null);
    }
  }

  function reorder(source: string, target: string) {
    if (disabled || source === target) return;
    const from = rows.findIndex(({ id }) => id === source);
    const to = rows.findIndex(({ id }) => id === target);
    if (from < 0 || to < 0) return;
    const next = [...rows];
    const [entry] = next.splice(from, 1);
    if (!entry) return;
    next.splice(to, 0, entry);
    void save(
      { before: rows.map(({ id }) => id), after: next.map(({ id }) => id) },
      next.map((row, sortOrder) => ({ ...row, sortOrder })),
    );
  }

  function changeStatus(
    id: string,
    field: "enabled" | "machineEnabled",
    checked: boolean,
  ) {
    if (disabled) return;
    void save(
      { id, [field]: checked },
      rows.map((row) => row.id === id ? { ...row, [field]: checked } : row),
    );
  }

  const columns: DataTableProps<PlatformApplication>["columns"] = [
    {
      id: "drag",
      size: 52,
      header: () => <span className="sr-only">Reorder</span>,
      cell: ({ row }) => (
        <ApplicationDragHandle
          application={row.original}
          disabled={disabled || rows.length < 2}
        />
      ),
    },
    { accessorKey: "clientId", header: "Client ID" },
    {
      accessorKey: "application",
      header: "Application",
      size: 120,
      cell: ({ row }) => row.original.application ?? "—",
    },
    {
      accessorKey: "enabled",
      header: "Enabled",
      size: 92,
      cell: ({ row }) => (
        <Switch
          checked={row.original.enabled}
          disabled={
            disabled ||
            (!row.original.enabled &&
              !row.original.application &&
              !row.original.machineEnabled)
          }
          aria-label={`Enable ${row.original.clientId}`}
          onCheckedChange={(checked) =>
            changeStatus(row.original.id, "enabled", checked)
          }
        />
      ),
    },
    {
      accessorKey: "machineEnabled",
      header: "Machine",
      size: 92,
      cell: ({ row }) => (
        <Switch
          checked={row.original.machineEnabled}
          disabled={
            disabled ||
            (row.original.enabled &&
              !row.original.application &&
              row.original.machineEnabled)
          }
          aria-label={`Enable machine access for ${row.original.clientId}`}
          onCheckedChange={(checked) =>
            changeStatus(row.original.id, "machineEnabled", checked)
          }
        />
      ),
    },
    { accessorKey: "sortOrder", header: "Order", size: 76 },
  ];

  if (applications.isError) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Platform applications</CardTitle>
        </CardHeader>
        <CardContent>
          <Empty role="status">
            <EmptyHeader>
              <EmptyTitle>
                {getPlatformApplicationReadError(applications.error)}
              </EmptyTitle>
            </EmptyHeader>
            <EmptyContent>
              <Button
                type="button"
                variant="outline"
                onClick={() => void applications.refetch()}
                disabled={applications.isFetching}
              >
                Retry
              </Button>
            </EmptyContent>
          </Empty>
        </CardContent>
      </Card>
    );
  }

  const pageSize = Math.max(rows.length, 1);
  return (
    <DragDropProvider
      onDragEnd={({ canceled, operation: { source, target } }) => {
        if (!canceled && source && target) {
          reorder(String(source.id), String(target.id));
        }
      }}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-muted-foreground">
          Sync adds new applications disabled and removes access for revoked bindings.
        </p>
        <Button type="button" variant="outline" disabled={disabled || applications.isPending}
          onClick={() => void save({ sync: true }, rows)}>
          Sync bindings
        </Button>
      </div>
      <DataTable inset
        nav={{ name: "Platform applications" }}
        columns={columns}
        data={rows}
        rowCount={rows.length}
        pageSizeOptions={[pageSize]}
        pagination={{ pageIndex: 0, pageSize }}
        onPaginationChange={() => undefined}
        getRowId={(row) => row.id}
        fluidColumn="clientId"
        enableRowSelection={false}
        emptyMessage="No applications configured"
        loading={applications.isPending}
        render={
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label="Reload"
            disabled={disabled || applications.isPending}
            onClick={() => void applications.refetch()}
          >
            <RotateCw aria-hidden="true" />
          </Button>
        }
      />
    </DragDropProvider>
  );
}
