import { requireAdminPageSession } from "@/layouts/guard"
import { OAuthScopes } from "@/features/admin/oauth/scope"

export default async function OAuthScopePage() {
  await requireAdminPageSession()
  return <OAuthScopes canPublish />
}
