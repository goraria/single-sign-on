import type { Context } from "hono"
import { authServer } from "@/lib/auth/server/index"
import { appUrl } from "@/utils/environment"
import { oauthTimeoutSchema } from "@/schemas/oauth-timeout"
import { rawPrepareOAuthTimeout } from "@/services/oauth-timeout"

export async function actSplat(context: Context) {
  return authServer.handler(context.req.raw)
}

export function actLegacyAuthDisabled() {
  return Response.json(
    {
      error: "legacy_sso_issue_disabled",
      message: "Use /auth/oauth2/authorize with authorization_code + PKCE.",
    },
    {
      status: 410,
      headers: {
        "Cache-Control": "no-store",
        Deprecation: "true",
        Link: '</auth/oauth2/authorize>; rel="successor-version"',
      },
    }
  )
}

export async function actPrepareOAuthTimeout(context: Context) {
  context.header("Cache-Control", "no-store")
  context.header("Referrer-Policy", "no-referrer")
  try {
    if (!appUrl) throw new Error("invalid_origin")
    if (
      context.req.header("origin") !== new URL(appUrl).origin ||
      context.req.header("sec-fetch-site") === "cross-site"
    )
      throw new Error("invalid_origin")
    if (
      context.req.header("content-type")?.split(";")[0] !== "application/json"
    )
      return context.json({ error: "invalid_request" }, 415)
    if (Number(context.req.header("content-length")) > 16384)
      return context.json({ error: "invalid_request" }, 413)
    const input = oauthTimeoutSchema.parse(await context.req.json())
    return context.json(
      await rawPrepareOAuthTimeout(input.oauth_query),
      200
    )
  } catch {
    // Never echo signed queries, client secrets or arbitrary redirect targets.
    return context.json({ error: "invalid_oauth_request" }, 400)
  }
}

export async function actOauthAuthorizationServerMetadata(context: Context) {
  return authServer.authorizationMetadata(context.req.raw)
}

export async function actOpenIdConfigurationMetadata(context: Context) {
  return authServer.openIdMetadata(context.req.raw)
}
