import Dashboard from "@/features/dashboard/admin/analytics"
import { requireAdminPageSession } from "@/layouts/guard"

export default async function Page() {
  await requireAdminPageSession({ forbidden: "/dashboard" })

  return <Dashboard />
}
