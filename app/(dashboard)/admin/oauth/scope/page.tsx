import { requireAdminPageSession } from "@/layouts/guard"
import { OAuthScopes } from "@/features/admin/oauth/scope"

export default async function OAuthScopePage() {
  const session = await requireAdminPageSession()
  return <OAuthScopes canPublish={session.user.role === "master"} />
}
