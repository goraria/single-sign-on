import "server-only"
import { getOAuthProviderApi } from "@better-auth/oauth-provider"
import {
  APIError,
  createAuthEndpoint,
  getAuthoritativeSessionFromCtx,
} from "better-auth/api"
import { mediaDelegationScopes } from "@/utils/oauth"
import { rawGetSsoMediaRegistration } from "@/services/media-registration"
import { rawGetUserProfileClaims } from "@/models/user"

// No HTTP endpoint: only the SSO server may delegate its verified session.
// Uses Better Auth's persisted, encrypted JWKS and current key rotation policy.
export function mediaAccess() {
  return {
    id: "sso-media-access",
    endpoints: {
      issueMediaAccessToken: createAuthEndpoint.serverOnly(
        { method: "POST", requireHeaders: true },
        async (ctx) => {
          const session = await getAuthoritativeSessionFromCtx(ctx)
          if (!session)
            throw new APIError("UNAUTHORIZED", { message: "unauthorized" })
          const profile = await rawGetUserProfileClaims(session.user.id)
          if (profile.status !== "active")
            throw new APIError("FORBIDDEN", { message: "inactive_user" })
          const policy = await rawGetSsoMediaRegistration().catch(() => {
            throw new APIError("SERVICE_UNAVAILABLE", {
              message: "sso_media_registration_required",
            })
          })
          const options = ctx.context.getPlugin("oauth-provider")?.options
          const expiresAt = Math.floor(session.session.expiresAt.getTime() / 1000)
          const lifetime = Math.min(policy.ttl, expiresAt - Math.floor(Date.now() / 1000))
          if (!options || lifetime <= 0)
            throw new APIError("UNAUTHORIZED", { message: "unauthorized" })

          // Companion endpoint only. No public grant or caller-supplied identity.
          const provider = getOAuthProviderApi(ctx, {
            ...options,
            accessTokenExpiresIn: lifetime,
            enforcePerClientResources: true,
          }, "urn:gorth:grant:avatar")
          const client = await provider.getClient(policy.clientId)
          if (!client || client.disabled || client.dpopBoundAccessTokens ||
              !mediaDelegationScopes.every((scope) =>
                options.scopes?.includes(scope) && client.scopes?.includes(scope)))
            throw new APIError("FORBIDDEN", { message: "invalid_media_client" })

          const issued = await provider.issueTokens({
            client,
            user: session.user,
            sessionId: session.session.id,
            resources: [policy.identifier],
            scopes: [...mediaDelegationScopes],
            accessTokenClaims: { status: profile.status },
          })
          if (issued.expires_at > expiresAt || issued.token_type.toLowerCase() !== "bearer" ||
              !mediaDelegationScopes.every((scope) => issued.scope.split(" ").includes(scope)))
            throw new APIError("FORBIDDEN", { message: "invalid_media_grant" })
          return { token: issued.access_token, resourceIdentifier: policy.identifier }
        }
      ),
    },
  } as const
}
