import { requireCommerceUser } from "@/lib/auth/server/organization-access"
import { rawGetCommerceAuthorization } from "@/services/organization-access"
import { HTTPException } from "hono/http-exception"
import { isInsufficientScopeError } from "better-auth/oauth2"
const headers = {
  "Cache-Control": "no-store, private",
  Pragma: "no-cache",
  "X-Content-Type-Options": "nosniff",
}
export async function actCommerceAuthorization(request: Request) {
  try {
    const actor = await requireCommerceUser(request)
    return Response.json(
      await rawGetCommerceAuthorization(actor.subject, actor.resource),
      { headers }
    )
  } catch (error) {
    const code = (error as { code?: string })?.code ?? ""
    const status =
      error instanceof HTTPException
        ? error.status
        : isInsufficientScopeError(error)
          ? 403
          : /^(ERR_JWT|ERR_JWS|ERR_JOSE)/.test(code)
            ? 401
            : 503
    return Response.json(
      {
        error:
          status === 401
            ? "unauthorized"
            : status === 403
              ? "forbidden"
              : "commerce_authorization_unavailable",
      },
      { status, headers }
    )
  }
}
