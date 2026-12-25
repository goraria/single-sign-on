import type { Metadata } from "next"
import { EditPage } from "@/features/admin/oauth/resource/edit/[id]"
import { requireAdminPageSession } from "@/layouts/guard"

export const metadata: Metadata = { title: "Edit OAuth resource" }

export default async function EditOAuthResourcePage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  await requireAdminPageSession()
  const { id } = await params
  return <EditPage id={id} />
}
