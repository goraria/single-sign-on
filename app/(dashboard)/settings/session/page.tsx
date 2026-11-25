import { redirect } from "next/navigation"
import type { Metadata } from "next"
import { AccountSessions } from "@/features/settings/sessions"
import { rawGetSession } from "@/services/session"

export const metadata: Metadata = { title: "Active sessions" }

export default async function AccountSessionsPage() {
  const session = await rawGetSession()
  if (!session?.user) redirect("/")
  return <AccountSessions />
}
