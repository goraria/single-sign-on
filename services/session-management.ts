import { type IncomingHttpHeaders } from "node:http"
import { eq } from "drizzle-orm"
import { database } from "@/database"
import { user } from "@/database/schema"
import { authServer } from "@/lib/auth/server/index"
import { fromNodeHeaders } from "better-auth/node"
import { rawCreateServiceError } from "@/models/index"
import { isAdminRole } from "@/utils/formatter"

export async function rawRequireAdminSession(headers: IncomingHttpHeaders) {
  const session = await authServer.api.getSession({
    headers: fromNodeHeaders(headers),
    query: { disableCookieCache: true },
  })

  if (!session?.user?.id) {
    throw rawCreateServiceError("unauthorized", 401)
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

  if (!adminUser || !isAdminRole(adminUser.role)) {
    throw rawCreateServiceError("forbidden", 403)
  }

  return adminUser
}
