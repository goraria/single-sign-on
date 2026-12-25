import type { Metadata } from "next"
import { EditPage } from "@/features/admin/oauth/client/edit/[id]"
import { requireAdminPageSession } from "@/layouts/guard"

export const metadata: Metadata = {
  title: "Edit Application",
}

export default async function EditApplicationPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  await requireAdminPageSession()

  const { id } = await params
  return <EditPage id={id} />
}
