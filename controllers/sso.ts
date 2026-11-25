import type { Context } from "hono"
import { oauthClientRedirectPolicySchema } from "@/schemas/sso"
import { rawGetOAuthClientRedirectPolicy } from "@/services/sso"

export async function actGetOAuthClientRedirectPolicy(context: Context) {
  const input = oauthClientRedirectPolicySchema.parse(await context.req.json())
  const allowed = await rawGetOAuthClientRedirectPolicy(input)
  return context.json({ allowed })
}
