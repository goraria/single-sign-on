import { handle } from "@hono/vercel"
import { Hono } from "hono"
import { http, httpError, httpMethods, httpNotFound } from "@/middlewares/http"
import { actHealth } from "@/controllers/shared"

const router = new Hono()
router.use(http)
router.onError(httpError)
router.notFound(httpNotFound)
router.use(httpMethods(router))
router.get("/health", actHealth)

export const runtime = "nodejs"
export const dynamic = "force-dynamic"
export const GET = handle(router)
export const HEAD = handle(router)
export const OPTIONS = handle(router)
