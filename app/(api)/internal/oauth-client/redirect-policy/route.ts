import { handle } from "@hono/vercel"
import { Hono } from "hono"
import { http, httpError, httpMethods, httpNotFound } from "@/middlewares/http"
import { ssoRoute } from "@/routes/auth"

const router = new Hono()
router.use(http)
router.onError(httpError)
router.notFound(httpNotFound)
router.use(httpMethods(router))
router.route("/internal", ssoRoute)

export const runtime = "nodejs"
export const dynamic = "force-dynamic"
export const POST = handle(router)
export const OPTIONS = handle(router)
