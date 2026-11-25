import type { Metadata } from "next"
import { OAuthConsents } from "@/features/admin/oauth/consent"
import { requireAdminPageSession } from "@/layouts/guard"

export const metadata: Metadata = { title: "OAuth consent" }

export default async function OAuthConsentsPage() {
  await requireAdminPageSession()
  return <OAuthConsents />
}
