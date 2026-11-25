import { rawGetSession } from "@/services/session"
import { getDashboardPath } from "@/utils/formatter"
import { DashboardNavigation } from "@/features/role-dashboard/navigation"

export async function DashboardRedirect() {
  const session = await rawGetSession()
  const href = session?.user
    ? getDashboardPath(session.user.role)
    : "/auth/sign-in?redirect=%2Fdashboard"
  return <DashboardNavigation href={href} />
}
