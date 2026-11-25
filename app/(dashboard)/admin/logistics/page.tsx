import Dashboard from "@/features/admin-dashboards/logistics"
import { requireAdminPageSession } from "@/layouts/guard"

export default async function Page() {
  await requireAdminPageSession({ forbidden: "/dashboard" })

  return <Dashboard />
}
