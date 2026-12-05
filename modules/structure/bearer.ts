import "server-only"
import { requestToResourceInput } from "better-auth/oauth2"

// Only transport validation is shared. Each guard retains its audience, scopes,
// lifetime, registry authorization and distinction between user/machine tokens.
export function requireServerBearerInput(
  request: Request,
  browserError: string,
  reject: (code: string, status: 401 | 403) => Error
) {
  if (
    ["cookie", "origin", "sec-fetch-site"].some((header) =>
      request.headers.has(header)
    )
  )
    throw reject(browserError, 403)
  const input = requestToResourceInput(request)
  if (
    !input.authorizationHeader ||
    !/^Bearer [^\s]+$/i.test(input.authorizationHeader)
  )
    throw reject("unauthorized", 401)
  input.authorizationHeader = "Bearer " + input.authorizationHeader.slice(7)
  return input
}
