import "server-only"
import { and, eq, sql } from "drizzle-orm"
import { database } from "@/database"
import {
  oauthClient,
  oauthBinding,
  oauthResource,
} from "@/database/schema"
import {
  awsAccessKeyId,
  awsSecretAccessKey,
  awsEndpointUrlS3,
  awsRegion,
  awsBucket,
} from "@/utils/environment"
import { storageConfigurationSchema } from "@/schemas/storage-credential"
import { rawCreateServiceError } from "@/models/index"

export function rawGetStorageConfiguration() {
  const config = storageConfigurationSchema.safeParse({
    endpoint: awsEndpointUrlS3,
    region: awsRegion,
    bucketName: awsBucket,
    accessKeyId: awsAccessKeyId,
    secretAccessKey: awsSecretAccessKey,
  })
  if (!config.success) throw rawCreateServiceError("storage_not_configured", 503)
  return config.data
}

// Signature verification is native Better Auth; this is current registry authorization.
export async function rawAuthorizeStorageClient(
  clientId: string,
  audience: string
) {
  const [client] = await database
    .select({
      disabled: oauthClient.disabled,
      authMethod: oauthClient.tokenEndpointAuthMethod,
      grants: oauthClient.grantTypes,
      machineScopes: oauthClient.clientCredentialsScopes,
      resourceDisabled: oauthResource.disabled,
      allowedScopes: oauthResource.allowedScopes,
      dpop: oauthResource.dpopBoundAccessTokensRequired,
      ttl: oauthResource.accessTokenTtl,
      purpose: sql<string>`${oauthClient.metadata}->>'purpose'`,
    })
    .from(oauthClient)
    .innerJoin(
      oauthBinding,
      eq(oauthClient.clientId, oauthBinding.clientId)
    )
    .innerJoin(
      oauthResource,
      eq(oauthResource.identifier, oauthBinding.resourceId)
    )
    .where(
      and(
        eq(oauthClient.clientId, clientId),
        eq(oauthResource.identifier, audience)
      )
    )
    .limit(1)
  if (
    !client ||
    client.disabled ||
    client.resourceDisabled ||
    client.dpop ||
    client.purpose !== "media-storage-credential-reader" ||
    client.authMethod !== "client_secret_basic" ||
    client.grants?.length !== 1 ||
    client.grants[0] !== "client_credentials" ||
    !client.machineScopes?.includes("storage:sso:credential") ||
    !client.allowedScopes?.includes("storage:sso:credential") ||
    !client.ttl ||
    client.ttl > 120
  ) {
    throw rawCreateServiceError("forbidden_storage_client", 403)
  }
}

export function rawGetStorageCredential(bucketName: string) {
  const config = rawGetStorageConfiguration()
  if (bucketName !== config.bucketName)
    throw rawCreateServiceError("forbidden_storage_bucket", 403)
  return config
}
