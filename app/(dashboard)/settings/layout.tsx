import type { ReactNode } from "react"
import { redirect } from "next/navigation"
import { rawGetSession } from "@/services/session"
import { DashboardShell } from "@/layouts/dashboard-shell"
import { SettingsContent } from "@/components/preference/settings-content"

export default async function Layout({ children }: { children: ReactNode }) {
  const session = await rawGetSession()
  if (!session?.user) redirect("/auth/sign-in?return_to=%2Fsettings")
  return (
    <DashboardShell section="settings">
      <SettingsContent>{children}</SettingsContent>
    </DashboardShell>
  )
}
