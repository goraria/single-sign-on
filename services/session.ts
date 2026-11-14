import "server-only"
import { cache } from "react"
import { headers } from "next/headers"
import { getRouteSession } from "@/services/route"

// React memoizes within one server render; sessions never share a cross-request cache.
export const getSession = cache(async () => {
  return getRouteSession((await headers()).get("cookie") ?? "")
})
