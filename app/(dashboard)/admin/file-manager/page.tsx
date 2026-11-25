import Dashboard from "@/features/admin-dashboards/file-manager"
import { requireAdminPageSession } from "@/layouts/guard"

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ view?: string | string[] }>
}) {
  await requireAdminPageSession({ forbidden: "/dashboard" })
  return <Dashboard searchParams={searchParams} />
}
