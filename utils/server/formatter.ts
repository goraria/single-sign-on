import { normalizeOrigin } from "@/utils/url"
import { type AdminSsoApplicationRecord } from "@/schemas/admin"
import { oauthClientMetadataSchema } from "@/schemas/database"
import { oauthManagementReference } from "@/utils/oauth"
import { appUrl } from "@/utils/environment"

export function matchesAvatarSignature(bytes: Uint8Array, contentType: string) {
  const starts = (expected: number[]) =>
    expected.every((byte, index) => bytes[index] === byte)
  if (contentType === "image/png")
    return starts([137, 80, 78, 71, 13, 10, 26, 10])
  if (contentType === "image/jpeg") return starts([255, 216, 255])
  if (contentType === "image/gif")
    return (
      starts([71, 73, 70, 56]) && [55, 57].includes(bytes[4]) && bytes[5] === 97
    )
  if (contentType === "image/webp")
    return (
      starts([82, 73, 70, 70]) &&
      [87, 69, 66, 80].every((byte, index) => bytes[index + 8] === byte)
    )
  return false
}

export function getCorsOrigins(): string[] {
  const origin = normalizeOrigin(appUrl)
  return origin ? [origin] : []
}

export function getStringClaim(value: unknown) {
  return typeof value === "string" && value ? value : null
}

export function getAudienceClaim(value: unknown) {
  if (typeof value === "string") return value
  if (Array.isArray(value)) {
    return (
      value.find(
        (audience): audience is string => typeof audience === "string"
      ) ?? null
    )
  }

  return null
}

function getOAuthClientMetadata(metadata: unknown) {
  const parsed = oauthClientMetadataSchema.safeParse(metadata)
  return parsed.success ? parsed.data : {}
}

export function formatSsoApplication(application: AdminSsoApplicationRecord) {
  const metadata = getOAuthClientMetadata(application.metadata)
  const commerceApplication = metadata.commerceApplication
  return {
    id: application.id,
    commerceApplication:
      commerceApplication === "marketplace" ||
      commerceApplication === "restaurant"
        ? commerceApplication
        : null,
    clientId: application.clientId,
    name: application.name ?? application.clientId,
    centrallyManaged: application.referenceId === oauthManagementReference,
    description: metadata.description ?? null,
    environment: metadata.environment === "local" ? "local" : "production",
    homepageUrl: application.uri,
    icon: application.icon,
    redirectUris: application.redirectUris,
    postLogoutRedirectUris: application.postLogoutRedirectUris ?? [],
    backchannelLogoutUri: application.backchannelLogoutUri ?? null,
    clientCredentialsScopes: application.clientCredentialsScopes ?? [],
    scopes: application.scopes ?? [],
    grantTypes: application.grantTypes ?? [],
    responseTypes: application.responseTypes ?? [],
    public: application.public ?? false,
    requirePKCE: application.requirePKCE ?? true,
    tokenEndpointAuthMethod:
      application.tokenEndpointAuthMethod ??
      (application.public ? "none" : "client_secret_basic"),
    skipConsent: application.skipConsent ?? false,
    disabled: application.disabled ?? false,
    createdAt: application.createdAt ?? new Date(0),
    updatedAt: application.updatedAt ?? application.createdAt ?? new Date(0),
  }
}
