import type { Metadata } from "next"
import { OAuthResources } from "@/features/admin/oauth/resource"
import { requireAdminPageSession } from "@/layouts/guard"

export const metadata: Metadata = { title: "OAuth resource" }

export default async function OAuthResourcesPage() {
  await requireAdminPageSession()
  return <OAuthResources />
}
