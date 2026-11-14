import "server-only"
import { requestToResourceInput } from "better-auth/oauth2"
import { createServiceError } from "@/services/helper"

export const accessTokenAlgorithms = ["RS256", "ES256", "EdDSA"]

// Only transport validation is shared. Each guard retains its audience, scopes,
// lifetime, registry authorization and distinction between user/machine tokens.
export function requireServerBearerInput(
  request: Request,
  browserError: string
) {
  if (
    ["cookie", "origin", "sec-fetch-site"].some((header) =>
      request.headers.has(header)
    )
  )
    throw createServiceError(browserError, 403)
  const input = requestToResourceInput(request)
  if (
    !input.authorizationHeader ||
    !/^Bearer [^\s]+$/i.test(input.authorizationHeader)
  )
    throw createServiceError("unauthorized", 401)
  input.authorizationHeader = "Bearer " + input.authorizationHeader.slice(7)
  return input
}
