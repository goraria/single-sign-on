import type { Context } from "hono"
import { rawCheckHealth } from "@/services/shared"

export function actHealth(context: Context) {
  return context.json({
    status: "OK",
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    memory: process.memoryUsage(),
  })
}
export function actParam(context: Context) {
  return context.json({ param: context.req.param("param") })
}
export function actQuery(context: Context) {
  return context.json({ query: context.req.query("q") })
}

export function actCheckHealth(service: string) {
  return async () => {
    const { data, status, headers } = await rawCheckHealth(service)
    const contentType = String(headers["content-type"] ?? "").split(";")[0]

    return new Response([204, 205, 304].includes(status) ? null : data, {
      status,
      headers: {
        "Cache-Control": "no-store",
        "Content-Type":
          contentType === "application/json"
            ? "application/json"
            : "text/plain; charset=utf-8",
        "X-Content-Type-Options": "nosniff",
      },
    })
  }
}
