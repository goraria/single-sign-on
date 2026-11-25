import type { Metadata } from "next"
import { AdminSessions } from "@/features/admin/session"
import { requireAdminPageSession } from "@/layouts/guard"

export const metadata: Metadata = { title: "Session" }

export default async function AdminSessionsPage() {
  await requireAdminPageSession()
  return <AdminSessions />
}
