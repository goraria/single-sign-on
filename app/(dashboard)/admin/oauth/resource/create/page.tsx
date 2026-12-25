import type { Metadata } from "next"
import { CreatePage } from "@/features/admin/oauth/resource/create"
import { requireAdminPageSession } from "@/layouts/guard"

export const metadata: Metadata = { title: "Create OAuth resource" }

export default async function CreateOAuthResourcePage() {
  await requireAdminPageSession()
  return <CreatePage />
}
