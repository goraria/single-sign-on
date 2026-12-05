import "server-only"
import { verifyAccessTokenRequest } from "better-auth/oauth2"
import { requireServerBearerInput } from "@/modules/structure/bearer"
import { resourceJwtOptions } from "@gorth-com/structure/modules/auth/server/resource-jwt"
import { betterAuthUrl } from "@/utils/environment"
import { rawCreateServiceError } from "@/models/index"
import { rawCheckCommerceNotificationClient } from "@/services/commerce-notification"

export async function requireCommerceNotificationClient(
  request: Request,
  application: string
) {
  const input = requireServerBearerInput(
    request,
    "machine_request_required",
    rawCreateServiceError
  )
  if (!betterAuthUrl) throw rawCreateServiceError("sso_not_configured", 503)
  // Both Route Handlers use the same registered OAuth resource identifier.
  const audience = new URL(
    "/auth/commerce/notification-recipient",
    betterAuthUrl
  ).href
  const claims = await verifyAccessTokenRequest(input, {
    jwksUrl: new URL("/auth/jwks", betterAuthUrl).href,
    requiredScopes: ["commerce:notification:recipient"],
    verifyOptions: resourceJwtOptions(new URL("/auth", betterAuthUrl).href, audience, {
      requiredClaims: ["iss", "aud", "sub", "client_id", "iat", "exp"],
      maxTokenAge: 120,
      clockTolerance: 0,
    }),
  })
  if (
    typeof claims.client_id !== "string" ||
    !claims.client_id ||
    claims.sub !== claims.client_id ||
    claims.sid !== undefined ||
    typeof claims.iat !== "number" ||
    typeof claims.exp !== "number" ||
    claims.exp <= claims.iat ||
    claims.exp - claims.iat > 120 ||
    (claims.status !== undefined && claims.status !== "active")
  )
    throw rawCreateServiceError("machine_request_required", 403)
  await rawCheckCommerceNotificationClient(claims.client_id, application, audience)
}
