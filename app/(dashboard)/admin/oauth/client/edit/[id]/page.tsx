import type { Metadata } from "next"
import { ApplicationEditor } from "@/components/form/oauth-client"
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
  return <ApplicationEditor id={id} />
}
