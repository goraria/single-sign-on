import Dashboard from "@/features/admin-dashboards/productivity"
import { requireAdminPageSession } from "@/layouts/guard"

export default async function Page() {
  await requireAdminPageSession({ forbidden: "/dashboard" })

  return <Dashboard />
}
