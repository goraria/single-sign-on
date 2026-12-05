import { createResourceServerChallenge } from "@better-auth/oauth-provider"
import { APIError } from "better-auth/api"
import { isInsufficientScopeError, verifyAccessTokenRequest } from "better-auth/oauth2"
import type { MiddlewareHandler } from "hono"
import { HTTPException } from "hono/http-exception"
import { resourceJwtOptions } from "@gorth-com/structure/modules/auth/server/resource-jwt"
import { hasOAuthBindingByClientIdAndResourceId } from "@/models/oauth-binding"
import { rawCreateServiceError } from "@/models/index"
import { requireServerBearerInput } from "@/modules/structure/bearer"
import { betterAuthUrl } from "@/utils/environment"
import { redirectPolicyScope } from "@/utils/oauth"

export function requireSsoClient(): MiddlewareHandler {
  return async (context, next) => {
    if (!betterAuthUrl)
      throw new HTTPException(503, { message: "redirect_policy_unavailable" })
    const audience = new URL(betterAuthUrl).origin
    const request = context.req.raw
    let claims: Awaited<ReturnType<typeof verifyAccessTokenRequest>>
    try {
      const input = requireServerBearerInput(request, "server_request_required", rawCreateServiceError)
      claims = await verifyAccessTokenRequest(input, {
        jwksUrl: new URL("/auth/jwks", betterAuthUrl).href,
        requiredScopes: [redirectPolicyScope],
        verifyOptions: resourceJwtOptions(new URL("/auth", betterAuthUrl).href, audience, {
          requiredClaims: ["sub", "iat", "exp", "iss", "aud", "azp"],
          maxTokenAge: 600,
          clockTolerance: 0,
        }),
      })
    } catch (error) {
      if (error instanceof HTTPException && error.status === 403) throw error
      const insufficientScope = isInsufficientScopeError(error)
      const challenge = createResourceServerChallenge(
        insufficientScope ? error : new APIError("UNAUTHORIZED", {
          ...(request.headers.has("authorization") ? { error: "invalid_token" } : {}),
        }),
        audience,
        { challengeScopes: [redirectPolicyScope] },
      )
      return context.json(
        { error: insufficientScope ? "insufficient_scope" : "unauthorized" },
        insufficientScope ? 403 : 401,
        Object.fromEntries(new Headers(challenge?.headers)),
      )
    }
    if (
      typeof claims.azp !== "string" ||
      !claims.azp ||
      claims.sub !== claims.azp ||
      claims.sid !== undefined ||
      (claims.client_id !== undefined && claims.client_id !== claims.azp) ||
      typeof claims.iat !== "number" ||
      typeof claims.exp !== "number" ||
      claims.exp <= claims.iat ||
      claims.exp - claims.iat > 600 ||
      !(await hasOAuthBindingByClientIdAndResourceId(claims.azp, audience))
    )
      throw new HTTPException(403, { message: "forbidden" })
    await next()
  }
}
