import type { ReactNode } from "react"
import { DashboardShell } from "@/layouts/dashboard-shell"
import { requireDashboardSession } from "@/layouts/guard"
import type { DashboardRole } from "@/utils/formatter"

export async function RoleDashboardLayout({
  children,
  role,
}: {
  children: ReactNode
  role: DashboardRole
}) {
  await requireDashboardSession(role)
  return <DashboardShell section={role}>{children}</DashboardShell>
}
