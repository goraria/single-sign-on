import type { MiddlewareHandler } from "hono"
import type { IncomingHttpHeaders } from "node:http"

import { rawRequireAdminSession } from "@/services/session-management"

export function requireAdmin(): MiddlewareHandler {
  return async (context, next) => {
    context.header("Cache-Control", "no-store")
    const actor = await rawRequireAdminSession(
      context.req.header() as IncomingHttpHeaders
    )
    context.set("adminActor", actor)
    await next()
  }
}
