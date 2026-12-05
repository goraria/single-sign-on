import { oauthProviderResourceClient } from "@better-auth/oauth-provider/resource-client"
import type { Context } from "hono"
import { oauthClientRedirectPolicySchema } from "@/schemas/sso"
import { rawGetOAuthClientRedirectPolicy } from "@/services/sso"
import { betterAuthUrl } from "@/utils/environment"
import { redirectPolicyScope } from "@/utils/oauth"

const resourceClient = oauthProviderResourceClient().getActions()

export async function actRedirectPolicyResourceMetadata(context: Context) {
  if (!betterAuthUrl) return context.json({ error: "redirect_policy_unavailable" }, 503)
  const metadata = await resourceClient.getProtectedResourceMetadata({
    resource: new URL(betterAuthUrl).origin,
    authorization_servers: [new URL("/auth", betterAuthUrl).href],
    bearer_methods_supported: ["header"],
    scopes_supported: [redirectPolicyScope],
  }, { externalScopes: [redirectPolicyScope] })
  return context.json(metadata)
}

export async function actGetOAuthClientRedirectPolicy(context: Context) {
  const input = oauthClientRedirectPolicySchema.parse(await context.req.json())
  const allowed = await rawGetOAuthClientRedirectPolicy(input)
  return context.json({ allowed })
}
