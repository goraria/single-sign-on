import type { Metadata } from "next"
import { Users } from "@/features/admin/user"
import { requireAdminPageSession } from "@/layouts/guard"

export const metadata: Metadata = {
  title: "User",
}

export default async function AdminUsersPage() {
  await requireAdminPageSession()

  return <Users />
}
