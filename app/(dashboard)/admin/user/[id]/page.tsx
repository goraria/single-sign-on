import type { Metadata } from "next"
import { UserDetails } from "@/features/admin/user/[id]"
import { requireAdminPageSession } from "@/layouts/guard"

export const metadata: Metadata = { title: "User details" }

export default async function UserDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  await requireAdminPageSession()
  const { id } = await params
  return <UserDetails id={id} />
}
