import { redirect } from "next/navigation"
import type { Metadata } from "next"
import { SecuritySettingsPage } from "@/features/settings/security"
import { rawGetSession } from "@/services/session"

export const metadata: Metadata = {
  title: "Security",
}

export default async function SecurityPage() {
  const session = await rawGetSession()
  if (!session?.user) redirect("/")

  return <SecuritySettingsPage />
}
