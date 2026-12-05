import { NextResponse } from "next/server"
import { appUrl, isDevelopment } from "@/utils/environment"
import { resolveInternalPath } from "@gorth-com/structure/utils/formatter"
import { getForwardedOrigin, hasSearchParameters, resolveOrigin } from "@/utils/formatter"

import { rawResolveRedirect } from "@/services/redirect"
import { isExternalRedirect } from "@/utils/oauth"

export async function actAuthOAuth(request: Request) {
  const { searchParams, origin } = new URL(request.url)
  const isOAuthProviderFlow = hasSearchParameters(searchParams, [
    "client_id",
    "redirect_uri",
    "response_type",
  ])

  if (isOAuthProviderFlow) {
    return NextResponse.redirect(
      `${origin}/auth/oauth2/authorize?${searchParams.toString()}`
    )
  }

  const next = searchParams.get("next")
  const publicOrigin = resolveOrigin(appUrl, origin)
  const externalTarget = await rawResolveRedirect(next, publicOrigin)

  if (externalTarget) {
    return NextResponse.redirect(
      `${origin}/auth/error?error=legacy_sso_issue_disabled`
    )
  }

  if (isExternalRedirect(next)) {
    return NextResponse.redirect(`${origin}/auth/error?error=invalid_redirect`)
  }

  const relativeNext = resolveInternalPath(next)
  const redirectOrigin = isDevelopment
    ? origin
    : getForwardedOrigin(request, origin)

  return NextResponse.redirect(`${redirectOrigin}${relativeNext}`)
}
