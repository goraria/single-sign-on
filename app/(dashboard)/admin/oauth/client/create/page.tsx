import type { Metadata } from "next"
import { CreatePage } from "@/features/admin/oauth/client/create"
import { requireAdminPageSession } from "@/layouts/guard"

export const metadata: Metadata = {
  title: "Create Application",
}

export default async function CreateApplicationPage() {
  await requireAdminPageSession()

  return <CreatePage />
}
