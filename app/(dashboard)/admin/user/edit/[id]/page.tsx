import type { Metadata } from "next"
import { UserEditor } from "@/components/admin/user-form"
import { requireAdminPageSession } from "@/layouts/guard"

export const metadata: Metadata = {
  title: "Edit User",
}

export default async function EditUserPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  await requireAdminPageSession()

  const { id } = await params
  return <UserEditor id={id} />
}
