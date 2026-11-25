import type { OAuthClientRedirectPolicy } from "@/schemas/sso"
import { rawIsOAuthClientRedirectAllowed } from "@/models/oauth-client"

export async function rawGetOAuthClientRedirectPolicy(
  input: OAuthClientRedirectPolicy
) {
  return rawIsOAuthClientRedirectAllowed(input.url, input.purpose)
}
