import type { Metadata } from "next"
import { ApplicationForm } from "@/components/admin/oauth-client-form"
import { requireAdminPageSession } from "@/layouts/guard"

export const metadata: Metadata = {
  title: "Create Application",
}

export default async function CreateApplicationPage() {
  await requireAdminPageSession()

  return <ApplicationForm />
}
