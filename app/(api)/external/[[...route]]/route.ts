import { handle } from "@hono/vercel"
import { Hono } from "hono"
import { http, httpError, httpNotFound, httpMethods } from "@/middlewares/http"
import { jwksRoute } from "@/routes/jwks"
import { ssoRoute } from "@/routes/auth"
import { serviceHealthRoute } from "@/routes/shared"
import { storageRoute } from "@/routes/storage"

const router = new Hono()
// Storage endpoints enforce their own session or bearer and body checks.
router.route("/external/storage", storageRoute)

router.use(http)
router.onError(httpError)
router.notFound(httpNotFound)
router.use(httpMethods(router))
router.route("/", serviceHealthRoute)
router.route("/external/discovery", jwksRoute)
router.route("/external", ssoRoute)

export const runtime = "nodejs"
export const dynamic = "force-dynamic"
export const GET = handle(router)
export const HEAD = handle(router)
export const POST = handle(router)
export const PUT = handle(router)
export const PATCH = handle(router)
export const DELETE = handle(router)
export const OPTIONS = handle(router)
