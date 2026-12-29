import { and, count, countDistinct, desc, eq, ilike, or, sql } from "drizzle-orm"
import { database } from "@/database"
import { session, user } from "@/database/schema"
import { authServer } from "@/lib/auth/server/index"
import { APIError } from "better-auth/api"
import { rawCreateServiceError } from "@/models/index"
import { adminSessionSelection, type AdminSessionQuery } from "@/schemas/admin-security"

export async function rawListSessionsManagement(options: AdminSessionQuery) {
  const where = and(
    options.userId ? eq(session.userId, options.userId) : undefined,
    options.search
      ? or(
          ilike(user.name, `%${options.search}%`),
          ilike(user.email, `%${options.search}%`),
          ilike(session.ipAddress, `%${options.search}%`),
          ilike(session.userAgent, `%${options.search}%`)
        )
      : undefined
  )
  const [items, totals] = await Promise.all([
    database
      .select(adminSessionSelection)
      .from(session)
      .innerJoin(user, eq(session.userId, user.id))
      .where(where)
      .orderBy(desc(session.updatedAt), desc(session.id))
      .limit(options.limit)
      .offset((options.page - 1) * options.limit),
    database
      .select({
        total: count(),
        active: count(sql`case when ${session.expiresAt} > now() then 1 end`),
        users: countDistinct(session.userId),
        expiring: count(sql`case when ${session.expiresAt} > now()
          and ${session.expiresAt} <= now() + interval '24 hours' then 1 end`),
      })
      .from(session)
      .innerJoin(user, eq(session.userId, user.id))
      .where(where),
  ])
  return {
    items,
    ...totals[0],
    page: options.page,
    limit: options.limit,
  }
}

export async function rawRevokeSessionManagement(id: string, headers: Headers) {
  const [target] = await database
    .select({ token: session.token, userId: session.userId })
    .from(session)
    .where(eq(session.id, id))
    .limit(1)
  if (!target) throw rawCreateServiceError("session_not_found", 404)
  try {
    await authServer.api.revokeUserSession({
      headers,
      body: { sessionToken: target.token },
    })
  } catch (error) {
    const status =
      error instanceof APIError && error.statusCode === 403
        ? 403
        : error instanceof APIError && error.statusCode === 401
          ? 401
          : 503
    throw rawCreateServiceError("session_revoke_failed", status)
  }
  return { id, userId: target.userId }
}

export async function rawRevokeUserSessionsManagement(id: string, headers: Headers) {
  const [target] = await database
    .select({ id: user.id })
    .from(user)
    .where(eq(user.id, id))
    .limit(1)
  if (!target) throw rawCreateServiceError("user_not_found", 404)
  try {
    await authServer.api.revokeUserSessions({ headers, body: { userId: id } })
  } catch (error) {
    const status =
      error instanceof APIError && error.statusCode === 403
        ? 403
        : error instanceof APIError && error.statusCode === 401
          ? 401
          : 503
    throw rawCreateServiceError("user_sessions_revoke_failed", status)
  }
  return { userId: id }
}
