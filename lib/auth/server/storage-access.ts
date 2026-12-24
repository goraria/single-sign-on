import "server-only"
import { verifyAccessTokenRequest } from "better-auth/oauth2"
import { betterAuthUrl, isProduction } from "@/utils/environment"
import { rawCreateServiceError } from "@/models/index"
import { rawAuthorizeStorageClient } from "@/services/storage-credential"
import { isLoopbackUrl } from "@/utils/formatter"
import { requireServerBearerInput } from "@/modules/structure/bearer"
import { resourceJwtOptions } from "@gorth-com/structure/modules/auth/server/resource-jwt"

export function storageCredentialAudience() {
  if (!betterAuthUrl) throw rawCreateServiceError("auth_not_configured", 503)
  const origin = new URL(betterAuthUrl)
  if (
    origin.username ||
    origin.password ||
    origin.search ||
    origin.hash ||
    origin.pathname !== "/" ||
    !(
      origin.protocol === "https:" ||
      (!isProduction && origin.protocol === "http:" && isLoopbackUrl(origin))
    )
  ) {
    throw rawCreateServiceError("invalid_auth_configuration", 503)
  }
  return new URL("/internal/storage/credential", origin).href
}

export function requireMediaStorageClient() {
  return async (request: Request) => {
    // This endpoint is not a browser API, even for an administrator's session.
    const input = requireServerBearerInput(
      request,
      "forbidden_browser_request",
      rawCreateServiceError
    )
    const audience = storageCredentialAudience()
    const claims = await verifyAccessTokenRequest(input, {
      jwksUrl: new URL("/auth/jwks", audience).href,
      requiredScopes: ["storage:sso:credential"],
      verifyOptions: resourceJwtOptions(
        new URL("/auth", audience).href,
        audience,
        {
          requiredClaims: ["iss", "aud", "sub", "client_id", "iat", "exp", "azp"],
          maxTokenAge: 120,
          clockTolerance: 0,
        }
      ),
    })
    if (
      typeof claims.azp !== "string" ||
      !claims.azp.trim() ||
      claims.sub !== claims.azp ||
      claims.sid !== undefined ||
      typeof claims.exp !== "number" ||
      typeof claims.iat !== "number" ||
      claims.exp - claims.iat > 120
    )
      throw rawCreateServiceError("forbidden_storage_client", 403)
    await rawAuthorizeStorageClient(claims.azp, audience)
  }
}
