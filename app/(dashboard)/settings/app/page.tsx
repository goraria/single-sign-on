import { redirect } from "next/navigation"
import type { Metadata } from "next"
import { Apps } from "@/features/settings/apps"
import { rawGetSession } from "@/services/session"

export const metadata: Metadata = {
  title: "Applications",
}

export default async function AppsPage() {
  const session = await rawGetSession()
  if (!session?.user) redirect("/")

  return <Apps />
}
