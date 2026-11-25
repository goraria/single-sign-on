import type { OAuthClientRedirectPolicy } from "@/schemas/sso"
import "server-only"
import { authServer } from "@/lib/auth/server/index"

import { rawIsOAuthClientRedirectAllowed } from "@/models/oauth-client"
import { appUrl } from "@/utils/environment"
import { requireUrl } from "@/utils/formatter"
import type { SignOutRouteRequest } from "@/utils/interface"

function getSsoServerBaseUrl() {
  return requireUrl(appUrl, "NEXT_PUBLIC_APP_URL")
}

export async function rawGetRouteSession(cookie: string) {
  return authServer.api.getSession({
    headers: new Headers({ Cookie: cookie }),
    query: { disableCookieCache: true },
  })
}

export async function rawSignOutRouteSession({
  cookie,
  origin,
}: SignOutRouteRequest) {
  return authServer.handler(
    new Request(new URL("/auth/sign-out", getSsoServerBaseUrl()), {
      method: "POST",
      headers: {
        Cookie: cookie ?? "",
        Origin: origin,
        "Content-Type": "application/json",
      },
      body: "{}",
    })
  )
}

export async function rawValidateOAuthRedirectPolicy(
  body: OAuthClientRedirectPolicy
) {
  return rawIsOAuthClientRedirectAllowed(body.url, body.purpose)
}
