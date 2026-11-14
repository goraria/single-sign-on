import { HTTPException } from "hono/http-exception"
import { isLoopbackUrl, isSafeOAuthHttpUrl } from "@/utils/url"

interface OAuthClientEnvironment {
  requirePKCE?: boolean | null
  clientCredentialsScopes?: string[]
  tokenEndpointAuthMethod?: string | null
  environment?: "local" | "production"
  homepageUrl?: string | null
  redirectUris: string[]
  postLogoutRedirectUris?: string[] | null
  backchannelLogoutUri?: string | null
}

export function assertOAuthClientEnvironment(input: OAuthClientEnvironment) {
  if (input.tokenEndpointAuthMethod === "none" && input.requirePKCE === false)
    throw new HTTPException(400, { message: "public_client_requires_pkce" })
  if (
    input.clientCredentialsScopes?.length &&
    input.tokenEndpointAuthMethod === "none"
  )
    throw new HTTPException(400, {
      message: "machine_scopes_require_confidential_client",
    })
  const environment = input.environment ?? "production"
  if (!["local", "production"].includes(environment))
    throw new HTTPException(400, {
      message: "oauth_client_environment_invalid",
    })
  const urls = [
    input.homepageUrl,
    ...input.redirectUris,
    ...(input.postLogoutRedirectUris ?? []),
    input.backchannelLogoutUri,
  ].filter((value): value is string => Boolean(value))
  for (const value of urls) {
    let url: URL
    try {
      url = new URL(value)
    } catch {
      throw new HTTPException(400, { message: "oauth_client_uri_invalid" })
    }
    if (
      !isSafeOAuthHttpUrl(url) ||
      isLoopbackUrl(url) !== (environment === "local")
    )
      throw new HTTPException(400, {
        message: "oauth_client_environment_mismatch",
      })
  }
}
