import "server-only"
import { verifyAccessTokenRequest } from "better-auth/oauth2"
import { betterAuthUrl, isProduction } from "@/utils/environment"
import { createServiceError } from "@/services/helper"
import { authorizeStorageClient } from "@/services/storage-credential"
import { isLoopbackUrl } from "@/utils/url"
import {
  accessTokenAlgorithms,
  requireServerBearerInput,
} from "@/lib/auth/server/bearer"

export function storageCredentialAudience() {
  if (!betterAuthUrl) throw createServiceError("auth_not_configured", 503)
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
    throw createServiceError("invalid_auth_configuration", 503)
  }
  return new URL("/internal/storage/credential", origin).href
}

export function requireMediaStorageClient() {
  return async (request: Request) => {
    // This endpoint is not a browser API, even for an administrator's session.
    const input = requireServerBearerInput(request, "forbidden_browser_request")
    const audience = storageCredentialAudience()
    const claims = await verifyAccessTokenRequest(input, {
      jwksUrl: new URL("/auth/jwks", audience).href,
      requiredScopes: ["storage:sso:credential"],
      verifyOptions: {
        issuer: new URL("/auth", audience).href,
        audience,
        typ: "at+jwt",
        algorithms: accessTokenAlgorithms,
        requiredClaims: ["iss", "aud", "sub", "client_id", "iat", "exp"],
        maxTokenAge: 120,
        clockTolerance: 0,
      },
    })
    if (
      typeof claims.client_id !== "string" ||
      claims.sub !== claims.client_id ||
      claims.sid !== undefined ||
      typeof claims.exp !== "number" ||
      typeof claims.iat !== "number" ||
      claims.exp - claims.iat > 120
    )
      throw createServiceError("forbidden_storage_client", 403)
    await authorizeStorageClient(claims.client_id, audience)
  }
}
