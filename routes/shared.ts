import { Hono } from "hono"
import { actCheckHealth, actHealth, actListHealthServices, actParam, actQuery } from "@/controllers/shared"
import { oauthDirectoryKeyPattern } from "@/utils/oauth"

const route = new Hono()
route.get("/health", actHealth)
route.get("/param/:param", actParam)
route.get("/query", actQuery)
route.get("/service", actListHealthServices)

export const serviceHealthRoute = new Hono()
serviceHealthRoute.get("/external/:service/health", actCheckHealth)

export function isServiceHealthPath(path: string) {
  const service = /^\/external\/([^/]+)\/health$/.exec(path)?.[1]
  return Boolean(service && oauthDirectoryKeyPattern.test(service))
}

export { route as sharedRoute }
