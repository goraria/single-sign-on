import { Hono } from "hono"
import { actCheckHealth, actHealth, actParam, actQuery } from "@/controllers/shared"

const route = new Hono()
route.get("/health", actHealth)
route.get("/param/:param", actParam)
route.get("/query", actQuery)

export const serviceHealthRoute = new Hono()
serviceHealthRoute.get("/external/notify/health", actCheckHealth("notify"))
serviceHealthRoute.get("/external/resource/health", actCheckHealth("resource"))
serviceHealthRoute.get("/external/discovery/health", actCheckHealth("discovery"))
serviceHealthRoute.get("/external/payment/health", actCheckHealth("payment"))
serviceHealthRoute.get("/external/billing/health", actCheckHealth("billing"))
serviceHealthRoute.get("/external/media/health", actCheckHealth("media"))
serviceHealthRoute.get("/external/insight/health", actCheckHealth("insight"))
serviceHealthRoute.get("/external/commerce/health", actCheckHealth("commerce"))

export function isServiceHealthPath(path: string) {
  return serviceHealthRoute.routes.some((route) => route.path === path)
}

export { route as sharedRoute }
