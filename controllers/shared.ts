import type { Context } from "hono"
import { rawCheckHealth, rawListHealthServices } from "@/services/shared"
import { oauthDirectoryKeyPattern } from "@/utils/oauth"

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

export async function actListHealthServices(context: Context) {
  return context.json(await rawListHealthServices(), 200, { "Cache-Control": "no-store" })
}

export async function actCheckHealth(context: Context) {
  const service = context.req.param("service")
  if (!service || !oauthDirectoryKeyPattern.test(service)) return context.notFound()
  const { body, status, headers } = await rawCheckHealth(service)
  const contentType = String(headers.get("content-type") ?? "").split(";")[0]

  return new Response([204, 205, 304].includes(status) ? null : body, {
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
