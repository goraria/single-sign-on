import { rawGetSession } from "@/services/session"
import { getDashboardPath } from "@/utils/formatter"
import { DashboardNavigation } from "@/features/dashboard/components/navigation"

export async function DashboardRedirect() {
  const session = await rawGetSession()
  const href = session?.user
    ? getDashboardPath(session.user.role)
    : "/auth/sign-in?return_to=%2Fdashboard"
  return <DashboardNavigation href={href} />
}
