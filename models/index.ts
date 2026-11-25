import { HTTPException } from "hono/http-exception"

export function rawCreateServiceError(
  message: string,
  statusCode: HTTPException["status"]
) {
  return new HTTPException(statusCode, { message })
}

export function rawIsServiceError(error: unknown) {
  return error instanceof HTTPException
}

export function rawIsUniqueViolation(error: unknown) {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === "23505"
  )
}
