import Dashboard from "@/features/admin/ecommerce"
import { requireAdminPageSession } from "@/layouts/guard"

export default async function Page() {
  await requireAdminPageSession({ forbidden: "/dashboard" })

  return <Dashboard />
}
