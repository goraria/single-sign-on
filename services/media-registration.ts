import "server-only"
import { parseDirectoryOrigin } from "@gorth-com/principle/utils/formatter"
import { rawListMediaOAuthBindings } from "@/models/oauth-binding"
import { isProduction, oauthClientId } from "@/utils/environment"
import { mediaDelegationScopes } from "@/utils/oauth"
import { isLoopbackUrl } from "@/utils/formatter"

// Registry decisions are persisted. Never silently create clients/resources
// or grant scopes from environment during a request.
export async function rawGetSsoMediaRegistration() {
  if (!oauthClientId) throw new Error("sso_media_registration_required")
  const environment = isProduction ? "production" : "local"
  const registrations = (await rawListMediaOAuthBindings(oauthClientId)).filter((row) => {
    if (row.clientDisabled || row.resourceDisabled) return false
    if (row.environment !== null) return row.environment === environment
    const endpoint = URL.parse(row.identifier)
    return endpoint && isLoopbackUrl(endpoint) === !isProduction
  })
  const [registration] = registrations
  if (
    registrations.length !== 1 ||
    !registration ||
    registration.dpopRequired ||
    registration.clientId !== oauthClientId ||
    !mediaDelegationScopes.every((scope) =>
      registration.scopes?.includes(scope)
    ) ||
    !mediaDelegationScopes.every((scope) =>
      registration.allowedScopes?.includes(scope)
    )
  ) {
    throw new Error("sso_media_registration_required")
  }
  // The resource identifier is both the destination and exact JWT audience.
  // Never select by display name, first matching row or an environment fallback.
  let origin: string
  try {
    origin = parseDirectoryOrigin(registration.identifier, {
      isLoopback: isLoopbackUrl,
      allowLoopback: !isProduction,
      requireLoopback: !isProduction,
    })
  } catch {
    throw new Error("invalid_media_resource_identifier")
  }
  if (registration.identifier !== origin)
    throw new Error("invalid_media_resource_identifier")
  const algorithm = registration.algorithm
  if (
    algorithm !== null &&
    algorithm !== "RS256" &&
    algorithm !== "ES256" &&
    algorithm !== "EdDSA"
  ) {
    throw new Error("unsupported_media_signing_policy")
  }
  const ttl = registration.ttl === null ? 120 : Math.min(120, registration.ttl)
  if (ttl < 1) throw new Error("invalid_media_token_lifetime")
  return {
    clientId: registration.clientId,
    identifier: registration.identifier,
    ttl,
    algorithm,
    keyId: registration.keyId,
  } as const
}
