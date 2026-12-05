import type { Metadata } from "next"
import { UserForm } from "@/components/form/user"
import { requireAdminPageSession } from "@/layouts/guard"

export const metadata: Metadata = {
  title: "Create User",
}

export default async function CreateUserPage() {
  await requireAdminPageSession()

  return <UserForm />
}
