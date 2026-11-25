import { handle } from "@hono/vercel"
import { Hono } from "hono"
import { legacyStorageCredentialRoute } from "@/routes/storage"

const router = new Hono()
router.route("/internal/storage", legacyStorageCredentialRoute)

export const runtime = "nodejs"
export const dynamic = "force-dynamic"
export const GET = handle(router)
export const HEAD = handle(router)
export const POST = handle(router)
export const PUT = handle(router)
export const PATCH = handle(router)
export const DELETE = handle(router)
export const OPTIONS = handle(router)
