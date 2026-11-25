import type { Metadata } from "next"
import { OAuthResourceEditor } from "@/components/admin/oauth-resource-form"
import { requireAdminPageSession } from "@/layouts/guard"

export const metadata: Metadata = { title: "Edit OAuth resource" }

export default async function EditOAuthResourcePage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  await requireAdminPageSession()
  const { id } = await params
  return <OAuthResourceEditor id={id} />
}
