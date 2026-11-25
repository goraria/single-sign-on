import type { Metadata } from "next"
import { AuditLogs } from "@/features/admin/audit-log"
import { requireAdminPageSession } from "@/layouts/guard"

export const metadata: Metadata = { title: "Audit log" }

export default async function AuditLogsPage() {
  await requireAdminPageSession()
  return <AuditLogs />
}
