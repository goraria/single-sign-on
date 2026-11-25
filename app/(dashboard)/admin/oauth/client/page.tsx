import type { Metadata } from "next"
import { Applications } from "@/features/admin/oauth/client"
import { requireAdminPageSession } from "@/layouts/guard"

export const metadata: Metadata = {
  title: "OAuth client",
}

export default async function AdminAppsPage() {
  await requireAdminPageSession()

  return <Applications />
}
