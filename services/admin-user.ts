import { type IncomingHttpHeaders } from "node:http"
import { and, asc, count, desc, eq, ilike, or } from "drizzle-orm"
import { database } from "@/database"
import { user } from "@/database/schema"
import { getAuth } from "@/lib/auth/server/index"
import { fromNodeHeaders } from "better-auth/node"
import {
  adminUserSelection,
  type AdminUserListQuery,
  type AdminUserPatch,
  type AdminUserPayload,
} from "@/schemas/admin"
import {
  createServiceError,
  isServiceError,
  isUniqueViolation,
} from "@/services/helper"

export async function listUsers(options: AdminUserListQuery) {
  try {
    const offset = (options.page - 1) * options.limit
    const search = options.search
      ? or(
          ilike(user.name, `%${options.search}%`),
          ilike(user.email, `%${options.search}%`),
          ilike(user.username, `%${options.search}%`)
        )
      : undefined
    const state =
      options.state === "banned"
        ? eq(user.banned, true)
        : options.state === "verified"
          ? and(eq(user.emailVerified, true), eq(user.banned, false))
          : options.state === "unverified"
            ? and(eq(user.emailVerified, false), eq(user.banned, false))
            : undefined
    const role = options.role ? eq(user.role, options.role) : undefined
    const where = and(search, state, role)
    const sortColumns = {
      name: user.name,
      email: user.email,
      role: user.role,
      state: user.banned,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    } as const
    const sortColumn = sortColumns[options.sortBy]
    const orderBy =
      options.sortOrder === "desc" ? desc(sortColumn) : asc(sortColumn)

    const [items, totals] = await Promise.all([
      database
        .select(adminUserSelection)
        .from(user)
        .where(where)
        .orderBy(orderBy, asc(user.id))
        .limit(options.limit)
        .offset(offset),
      database.select({ total: count() }).from(user).where(where),
    ])

    return {
      items,
      total: totals[0]?.total ?? 0,
      page: options.page,
      limit: options.limit,
    }
  } catch (error) {
    if (isServiceError(error)) throw error
    throw createServiceError("users_list_failed", 500)
  }
}

export async function getUserById(id: string) {
  try {
    if (!id) throw createServiceError("user_id_required", 400)

    const [foundUser] = await database
      .select(adminUserSelection)
      .from(user)
      .where(eq(user.id, id))
      .limit(1)

    if (!foundUser) throw createServiceError("user_not_found", 404)
    return foundUser
  } catch (error) {
    if (isServiceError(error)) throw error
    throw createServiceError("user_read_failed", 500)
  }
}

export async function createUser(
  input: AdminUserPayload,
  headers: IncomingHttpHeaders
) {
  try {
    const result = await (
      await getAuth()
    ).api.createUser({
      headers: fromNodeHeaders(headers),
      body: {
        name: input.name,
        email: input.email,
        password: input.password,
        role: input.role,
        data: {
          username: input.username,
          firstName: input.firstName,
          lastName: input.lastName,
          emailVerified: input.emailVerified,
          image: input.image ?? null,
        },
      },
    })

    if (input.banned) {
      const banExpiresIn = input.banExpires
        ? Math.max(
            1,
            Math.ceil((input.banExpires.getTime() - Date.now()) / 1000)
          )
        : undefined

      await (
        await getAuth()
      ).api.banUser({
        headers: fromNodeHeaders(headers),
        body: {
          userId: result.user.id,
          ...(input.banReason ? { banReason: input.banReason } : {}),
          ...(banExpiresIn ? { banExpiresIn } : {}),
        },
      })
    }

    return getUserById(result.user.id)
  } catch (error) {
    if (isServiceError(error)) throw error
    if (isUniqueViolation(error)) {
      throw createServiceError("email_or_username_already_exists", 409)
    }
    throw createServiceError("user_create_failed", 500)
  }
}

export async function updateUser(
  id: string,
  input: AdminUserPatch,
  headers: IncomingHttpHeaders
) {
  try {
    if (!id) throw createServiceError("user_id_required", 400)

    if (!Object.keys(input).length) {
      throw createServiceError("user_update_payload_required", 400)
    }

    await getUserById(id)

    const authHeaders = fromNodeHeaders(headers)
    const {
      password: nextPassword,
      role: nextRole,
      banned: nextBanned,
      banExpires,
      banReason,
      ...profile
    } = input

    if (Object.keys(profile).length) {
      await (
        await getAuth()
      ).api.adminUpdateUser({
        headers: authHeaders,
        body: {
          userId: id,
          data: profile,
        },
      })
    }

    if (nextRole) {
      await (
        await getAuth()
      ).api.setRole({
        headers: authHeaders,
        body: { userId: id, role: nextRole },
      })
    }

    if (nextPassword) {
      await (
        await getAuth()
      ).api.setUserPassword({
        headers: authHeaders,
        body: { userId: id, newPassword: nextPassword },
      })
    }

    if (nextBanned === false) {
      await (
        await getAuth()
      ).api.unbanUser({
        headers: authHeaders,
        body: { userId: id },
      })
    } else if (nextBanned === true) {
      const banExpiresIn = banExpires
        ? Math.max(1, Math.ceil((banExpires.getTime() - Date.now()) / 1000))
        : undefined

      await (
        await getAuth()
      ).api.banUser({
        headers: authHeaders,
        body: {
          userId: id,
          ...(banReason ? { banReason } : {}),
          ...(banExpiresIn ? { banExpiresIn } : {}),
        },
      })
    }

    return getUserById(id)
  } catch (error) {
    if (isServiceError(error)) throw error
    if (isUniqueViolation(error)) {
      throw createServiceError("email_or_username_already_exists", 409)
    }
    throw createServiceError("user_update_failed", 500)
  }
}
