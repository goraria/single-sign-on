import "server-only"
import { and, eq, isNull, or } from "drizzle-orm"
import { database } from "@/database"
import { oauthBinding, oauthClient, oauthResource } from "@/database/schema"
import { authServer } from "@/lib/auth/server/index"
import { rawRequireOAuthResourceById } from "@/models/oauth-resource"
import { rawRequireOAuthClientById } from "@/models/oauth-client"

export function rawListEnabledOAuthBindings() {
  return database
    .select({
      clientId: oauthBinding.clientId,
      resourceId: oauthBinding.resourceId,
      metadata: oauthBinding.metadata,
    })
    .from(oauthBinding)
    .innerJoin(oauthClient, eq(oauthClient.clientId, oauthBinding.clientId))
    .innerJoin(oauthResource, eq(oauthResource.identifier, oauthBinding.resourceId))
    .where(and(
      or(eq(oauthClient.disabled, false), isNull(oauthClient.disabled)),
      eq(oauthResource.disabled, false)
    ))
}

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
