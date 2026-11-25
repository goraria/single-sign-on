import { redirect } from "next/navigation"
import type { Metadata } from "next"
import { NotificationSettingsPage } from "@/features/settings/notification"
import { rawGetSession } from "@/services/session"

export const metadata: Metadata = {
  title: "Notifications",
}

export default async function NotificationPage() {
  const session = await rawGetSession()
  if (!session?.user) redirect("/")

  return <NotificationSettingsPage />
}
