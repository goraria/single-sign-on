import { RoleDashboard } from "@/features/dashboard/role"

export const metadata = { title: "User dashboard" }
export default function Page() {
  return <RoleDashboard role="user" />
}
