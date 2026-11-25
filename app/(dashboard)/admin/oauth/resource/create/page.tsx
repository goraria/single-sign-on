import type { Metadata } from "next"
import { OAuthResourceForm } from "@/components/admin/oauth-resource-form"
import { requireAdminPageSession } from "@/layouts/guard"

export const metadata: Metadata = { title: "Create OAuth resource" }

export default async function CreateOAuthResourcePage() {
  await requireAdminPageSession()
  return <OAuthResourceForm />
}
