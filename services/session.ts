import "server-only"
import { cache } from "react"
import { headers } from "next/headers"
import { rawGetRouteSession } from "@/services/route"

// React memoizes within one server render; sessions never share a cross-request cache.
export const rawGetSession = cache(async () => {
  return rawGetRouteSession((await headers()).get("cookie") ?? "")
})
