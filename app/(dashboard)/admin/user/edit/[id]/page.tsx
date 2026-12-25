import type { Metadata } from "next"
import { EditPage } from "@/features/admin/user/edit/[id]"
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
  return <EditPage id={id} />
}
