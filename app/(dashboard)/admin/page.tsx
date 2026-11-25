import Dashboard from "@/features/admin-dashboards/default"
import { requireAdminPageSession } from "@/layouts/guard"

export const metadata = { title: "Default" }

export default async function Page() {
  await requireAdminPageSession({ unauthenticated: "/auth/sign-in?redirect=%2Fadmin", forbidden: "/dashboard" })
  return <Dashboard />
}
