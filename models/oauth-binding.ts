import "server-only"
import { eq } from "drizzle-orm"
import { database } from "@/database"
import { oauthBinding } from "@/database/schema"
import { authServer } from "@/lib/auth/server/index"
import { rawRequireOAuthResourceById } from "@/models/oauth-resource"
import { rawRequireOAuthClientById } from "@/models/oauth-client"

export async function rawListOAuthBindingsManagement(id: string) {
  const client = await rawRequireOAuthClientById(id)
  return database
    .select({ resourceIdentifier: oauthBinding.resourceId })
    .from(oauthBinding)
    .where(eq(oauthBinding.clientId, client.clientId))
}

export async function rawLinkOAuthBindingManagement(
  id: string,
  resourceId: string,
  headers: Headers
) {
  const [client, resource] = await Promise.all([
    rawRequireOAuthClientById(id),
    rawRequireOAuthResourceById(resourceId),
  ])
  return authServer.api.adminLinkClientResource({
    headers,
    params: {
      identifier: encodeURIComponent(resource.identifier),
      client_id: client.clientId,
    },
  })
}

export async function rawUnlinkOAuthBindingManagement(
  id: string,
  resourceId: string,
  headers: Headers
) {
  const [client, resource] = await Promise.all([
    rawRequireOAuthClientById(id),
    rawRequireOAuthResourceById(resourceId),
  ])
  return authServer.api.adminUnlinkClientResource({
    headers,
    params: {
      identifier: encodeURIComponent(resource.identifier),
      client_id: client.clientId,
    },
  })
}
