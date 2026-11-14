import {
  APIError,
  createAuthMiddleware,
  getSessionFromCtx,
} from "better-auth/api"
import { assertOAuthClientEnvironment } from "@/schemas/oauth-client-policy"

interface RegisteredClientPolicy {
  uri?: string | null
  redirectUris: string[]
  postLogoutRedirectUris?: string[] | null
  backchannelLogoutUri?: string | null
  metadata?: Record<string, unknown> | null
}

/** Native APIs and the admin gateway share this policy; no client-ID conventions. */
export function createOAuthClientRegistrationPolicy(options: {
  getAdministratorRole: (userId: string | undefined) => Promise<string | null>
}) {
  return createAuthMiddleware(async (context) => {
    const creating = [
      "/admin/oauth2/create-client",
      "/oauth2/create-client",
      "/oauth2/register",
    ].includes(context.path)
    const updating = [
      "/admin/oauth2/update-client",
      "/oauth2/update-client",
    ].includes(context.path)
    if (!creating && !updating) return

    const input = updating ? context.body?.update : context.body
    if (!input || typeof input !== "object") return // Native schema reports malformed input.
    const method = input.token_endpoint_auth_method
    if (
      method !== undefined &&
      method !== "none" &&
      method !== "client_secret_basic"
    )
      throw new APIError("BAD_REQUEST", {
        error: "invalid_client_metadata",
        error_description: "Confidential clients must use client_secret_basic",
      })

    const current =
      updating && typeof context.body?.client_id === "string"
        ? await context.context.adapter.findOne<RegisteredClientPolicy>({
            model: "oauthClient",
            where: [{ field: "clientId", value: context.body.client_id }],
          })
        : null
    // Preserve native not-found/ownership checks. No lookup by name or suffix.
    if (updating && !current) return
    const metadata =
      input.metadata === undefined ? current?.metadata : input.metadata
    const environment = metadata?.environment ?? "production"
    if (environment === "local") {
      const session = await getSessionFromCtx(context)
      const role = await options.getAdministratorRole(session?.user.id)
      if (!session || !["admin", "master"].includes(role ?? ""))
        throw new APIError("FORBIDDEN", {
          error: "access_denied",
          error_description:
            "Only SSO administrators may register local clients",
        })
    }
    try {
      assertOAuthClientEnvironment({
        environment,
        homepageUrl: input.client_uri ?? current?.uri,
        redirectUris: input.redirect_uris ?? current?.redirectUris ?? [],
        postLogoutRedirectUris:
          input.post_logout_redirect_uris ?? current?.postLogoutRedirectUris,
        backchannelLogoutUri:
          input.backchannel_logout_uri ?? current?.backchannelLogoutUri,
        tokenEndpointAuthMethod: method,
        requirePKCE: input.require_pkce,
        clientCredentialsScopes: input.client_credentials_scopes,
      })
    } catch (error) {
      throw new APIError("BAD_REQUEST", {
        error: "invalid_client_metadata",
        error_description:
          error instanceof Error
            ? error.message
            : "Invalid client environment or URI",
      })
    }
  })
}
