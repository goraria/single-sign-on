import "server-only"
import { and, eq, isNull, or, sql } from "drizzle-orm"
import { database } from "@/database"
import { oauthBinding, oauthClient, oauthResource } from "@/database/schema"
import { authServer } from "@/lib/auth/server/index"
import { commerceOAuthResourcePredicate, rawRequireOAuthResourceById } from "@/models/oauth-resource"
import { rawRequireOAuthClientById } from "@/models/oauth-client"

export function rawListEnabledOAuthBindings() {
  return database
    .select({
      clientId: oauthBinding.clientId,
      resourceId: oauthBinding.resourceId,
    })
    .from(oauthBinding)
    .innerJoin(oauthClient, eq(oauthClient.clientId, oauthBinding.clientId))
    .innerJoin(oauthResource, eq(oauthResource.identifier, oauthBinding.resourceId))
    .where(and(
      or(eq(oauthClient.disabled, false), isNull(oauthClient.disabled)),
      eq(oauthResource.disabled, false)
    ))
}

export async function hasOAuthBindingByClientIdAndResourceId(
  clientId: string,
  resourceId: string,
) {
  const [binding] = await database.select({ clientId: oauthBinding.clientId })
    .from(oauthBinding)
    .innerJoin(oauthClient, eq(oauthClient.clientId, oauthBinding.clientId))
    .innerJoin(oauthResource, eq(oauthResource.identifier, oauthBinding.resourceId))
    .where(and(
      eq(oauthBinding.clientId, clientId),
      eq(oauthBinding.resourceId, resourceId),
      eq(oauthClient.disabled, false),
      eq(oauthResource.disabled, false),
    ))
    .limit(1)
  return Boolean(binding)
}

export function rawListMediaOAuthBindings(clientId: string) {
  const serviceKey = sql<string>`${oauthResource.metadata}->>'serviceKey'`
  return database
    .select({
      clientId: oauthClient.clientId,
      identifier: oauthResource.identifier,
      environment: sql<string | null>`${oauthResource.metadata}->>'environment'`,
      clientDisabled: oauthClient.disabled,
      scopes: oauthClient.scopes,
      resourceDisabled: oauthResource.disabled,
      allowedScopes: oauthResource.allowedScopes,
      ttl: oauthResource.accessTokenTtl,
      algorithm: oauthResource.signingAlgorithm,
      keyId: oauthResource.signingKeyId,
      dpopRequired: oauthResource.dpopBoundAccessTokensRequired,
    })
    .from(oauthBinding)
    .innerJoin(oauthClient, eq(oauthClient.clientId, oauthBinding.clientId))
    .innerJoin(oauthResource, eq(oauthResource.identifier, oauthBinding.resourceId))
    .where(and(
      eq(oauthBinding.clientId, clientId),
      or(
        eq(serviceKey, "media"),
        and(
          sql`not (${oauthResource.metadata} ? 'serviceKey')`,
          sql`${oauthResource.metadata}->>'application' = 'shared-media-storage'`
        )
      )
    ))
}

export async function rawGetCommerceOAuthBinding(clientId: string, identifier: string) {
  const [client] = await database
    .select({
      metadata: oauthClient.metadata,
      scopes: oauthClient.scopes,
      referenceId: oauthClient.referenceId,
    })
    .from(oauthBinding)
    .innerJoin(oauthClient, eq(oauthClient.clientId, oauthBinding.clientId))
    .innerJoin(oauthResource, eq(oauthResource.identifier, oauthBinding.resourceId))
    .where(and(
      eq(oauthBinding.clientId, clientId),
      eq(oauthResource.identifier, identifier),
      eq(oauthClient.disabled, false),
      eq(oauthResource.disabled, false),
      commerceOAuthResourcePredicate,
    ))
    .limit(1)
  return client
}

export async function rawGetOAuthBindingClientManagement(
  clientId: string,
  resourceIdentifier: string,
) {
  const [client] = await database
    .select({
      grantTypes: oauthClient.grantTypes,
      machineScopes: oauthClient.clientCredentialsScopes,
    })
    .from(oauthBinding)
    .innerJoin(oauthClient, eq(oauthClient.clientId, oauthBinding.clientId))
    .where(and(
      eq(oauthBinding.clientId, clientId),
      eq(oauthBinding.resourceId, resourceIdentifier),
      or(eq(oauthClient.disabled, false), isNull(oauthClient.disabled)),
    ))
    .limit(1);
  return client;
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
