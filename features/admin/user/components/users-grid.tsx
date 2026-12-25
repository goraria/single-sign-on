import type { ReactTable } from "@gorth-com/primitive/cores/tanstack/table";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@gorth-com/primitive/custom/card";
import { Empty, EmptyDescription } from "@gorth-com/primitive/custom/empty";
import type { DataTableFeatures } from "@gorth-com/primitive/utils/interface";

import type { AdminUser as UserRow } from "@/utils/interface";
import { SelectRow } from "./select-row";
import Link from "next/link";
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@gorth-com/primitive/custom/avatar";
import { formatUserInitials } from "@gorth-com/primitive/utils/formatter";
import { renderUserStatus, renderUserRole } from "@/utils/renderer";
import { formatDate } from "@/utils/formatter";

export function UsersGrid({
  table,
}: {
  table: ReactTable<DataTableFeatures, UserRow>;
}) {
  const { rows } = table.getRowModel();

  return (
    <div className="@container px-4">
      <div className="grid gap-4 @min-[31rem]:grid-cols-2 @min-[47rem]:grid-cols-3 @min-[63rem]:grid-cols-4">
        {rows.map((row) => {
          const user = row.original;

          return (
            <Card
              key={row.id}
              className="border-border/60 ring-muted/60 data-[state=selected]:bg-muted min-w-0 border ring-4 transition-colors"
              data-state={
                table.state.rowSelection[row.id] ? "selected" : undefined
              }
            >
              <CardHeader className="gap-2.5">
                <div className="flex items-start justify-between">
                  <Avatar>
                    <AvatarImage src={user.image ?? undefined} alt="" />
                    <AvatarFallback>
                      {formatUserInitials(user.name)}
                    </AvatarFallback>
                  </Avatar>
                  <SelectRow row={row} className="size-3.5" />
                </div>
                <div className="grid gap-0.5 wrap-anywhere">
                  <CardTitle className="leading-tight tracking-tight">
                    <Link href={`/admin/user/${user.id}`}>{user.name}</Link>
                  </CardTitle>
                  <CardDescription className="text-[13px] leading-5">
                    {user.email}
                  </CardDescription>
                </div>
              </CardHeader>

              <CardContent className="grid gap-3 text-[13px] leading-5 wrap-anywhere">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="grid gap-0.5">
                    <span className="leading-none">
                      {renderUserRole(user.role)}
                    </span>
                    <span className="text-muted-foreground">
                      <Link href={`/admin/user/edit/${user.id}`}>Edit</Link>
                    </span>
                  </div>
                  {renderUserStatus(user)}
                </div>
                <dl className="grid gap-3">
                  <div className="grid gap-0.5">
                    <dt className="text-muted-foreground text-xs">Modified</dt>
                    <dd>{formatDate(user.updatedAt)}</dd>
                  </div>
                  <div className="grid gap-0.5">
                    <dt className="text-muted-foreground text-xs">Joined</dt>
                    <dd className="tabular-nums">
                      {formatDate(user.createdAt)}
                    </dd>
                  </div>
                </dl>
              </CardContent>
            </Card>
          );
        })}
        {!rows.length && (
          <Empty className="col-span-full border">
            <EmptyDescription>No results.</EmptyDescription>
          </Empty>
        )}
      </div>
    </div>
  );
}
