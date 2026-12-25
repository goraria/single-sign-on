import type { Metadata } from "next"
import { CreatePage } from "@/features/admin/user/create"
import { requireAdminPageSession } from "@/layouts/guard"

export const metadata: Metadata = {
  title: "Create User",
}

export default async function CreateUserPage() {
  await requireAdminPageSession()

  return <CreatePage />
}
