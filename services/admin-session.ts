import { type IncomingHttpHeaders } from "node:http"
import { eq } from "drizzle-orm"
import { database } from "@/database"
import { user } from "@/database/schema"
import { getAuth } from "@/lib/auth/server/index"
import { fromNodeHeaders } from "better-auth/node"
import { createServiceError } from "@/services/helper"

const adminRoles = new Set(["admin", "master"])

export async function requireAdminSession(headers: IncomingHttpHeaders) {
  const session = await (
    await getAuth()
  ).api.getSession({
    headers: fromNodeHeaders(headers),
    query: { disableCookieCache: true },
  })

  if (!session?.user?.id) {
    throw createServiceError("unauthorized", 401)
  }

  const [adminUser] = await database
    .select({
      id: user.id,
      role: user.role,
      name: user.name,
      email: user.email,
    })
    .from(user)
    .where(eq(user.id, session.user.id))
    .limit(1)

  if (!adminUser || !adminRoles.has(adminUser.role)) {
    throw createServiceError("forbidden", 403)
  }

  return adminUser
}
