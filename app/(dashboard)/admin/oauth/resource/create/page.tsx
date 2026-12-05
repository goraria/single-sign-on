import type { Metadata } from "next"
import { OAuthResourceForm } from "@/components/form/oauth-resource"
import { requireAdminPageSession } from "@/layouts/guard"

export const metadata: Metadata = { title: "Create OAuth resource" }

export default async function CreateOAuthResourcePage() {
  await requireAdminPageSession()
  return <OAuthResourceForm />
}
