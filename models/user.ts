import "server-only"
import { rawGetSsoApplicationContext } from "@/models/oauth-client"
import { getAudienceClaim, getStringClaim } from "@gorth-com/structure/utils/formatter"
import { isAdminRole } from "@/utils/formatter"
import { betterAuthUrl } from "@/utils/environment"
import { eq, and, asc, count, desc, ilike, or } from "drizzle-orm"
import { database } from "@/database"
import { user } from "@/database/schema"
import { type IncomingHttpHeaders } from "node:http"
import { authServer } from "@/lib/auth/server/index"
import { fromNodeHeaders } from "better-auth/node"
import { adminUserSelection, type AdminUserListQuery, type AdminUserPatch, type AdminUserPayload } from "@/schemas/admin"
import { rawCreateServiceError, rawIsServiceError, rawIsUniqueViolation } from "@/models/index"

export async function rawGetUserProfileClaims(userId: string) {
  const [profile] = await database
    .select({
      name: user.name,
      username: user.username,
      firstName: user.firstName,
      lastName: user.lastName,
      image: user.image,
      role: user.role,
      status: user.status,
      banned: user.banned,
      banExpires: user.banExpires,
    })
    .from(user)
    .where(eq(user.id, userId))
    .limit(1)

  if (!profile) return {}

  return {
    name: profile.name,
    preferred_username: profile.username,
    given_name: profile.firstName,
    family_name: profile.lastName,
    picture: profile.image,
    role: profile.role,
    status:
      profile.banned &&
      (!profile.banExpires || profile.banExpires.getTime() > Date.now())
        ? "suspended"
        : profile.status,
  }
}

export async function rawGetOAuthAdministratorRoleManagement(userId: string | undefined) {
  if (!userId) return null
  const [actor] = await database
    .select({ role: user.role })
    .from(user)
    .where(eq(user.id, userId))
    .limit(1)
  return actor && isAdminRole(actor.role) ? actor.role : null
}

export async function rawGetUserInfoClaims(
  payload: {
    sub?: unknown
    client_id?: unknown
    azp?: unknown
    aud?: unknown
  },
  scopes: readonly string[]
) {
  const userId = getStringClaim(payload.sub)
  const clientId =
    getStringClaim(payload.client_id) ?? getStringClaim(payload.azp)

  const profile =
    userId && scopes.includes("profile")
      ? await rawGetUserProfileClaims(userId)
      : {}

  if (!clientId) return profile

  const application = await rawGetSsoApplicationContext(clientId)

  return {
    ...profile,
    [new URL("/claims/app", betterAuthUrl).href]: {
      id: clientId,
      name: application?.name ?? null,
      origin: getAudienceClaim(payload.aud),
      homepage_url: application?.homepageUrl ?? null,
      scopes,
      provider: "better-auth-oauth-provider",
    },
  }
}

export async function rawListUsersManagement(options: AdminUserListQuery) {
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
    if (rawIsServiceError(error)) throw error
    throw rawCreateServiceError("users_list_failed", 500)
  }
}

export async function rawGetUserByIdManagement(id: string) {
  try {
    if (!id) throw rawCreateServiceError("user_id_required", 400)

    const [foundUser] = await database
      .select(adminUserSelection)
      .from(user)
      .where(eq(user.id, id))
      .limit(1)

    if (!foundUser) throw rawCreateServiceError("user_not_found", 404)
    return foundUser
  } catch (error) {
    if (rawIsServiceError(error)) throw error
    throw rawCreateServiceError("user_read_failed", 500)
  }
}

export async function rawCreateUserManagement(
  input: AdminUserPayload,
  headers: IncomingHttpHeaders
) {
  try {
    const result = await authServer.api.createUser({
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

      await authServer.api.banUser({
        headers: fromNodeHeaders(headers),
        body: {
          userId: result.user.id,
          ...(input.banReason ? { banReason: input.banReason } : {}),
          ...(banExpiresIn ? { banExpiresIn } : {}),
        },
      })
    }

    return rawGetUserByIdManagement(result.user.id)
  } catch (error) {
    if (rawIsServiceError(error)) throw error
    if (rawIsUniqueViolation(error)) {
      throw rawCreateServiceError("email_or_username_already_exists", 409)
    }
    throw rawCreateServiceError("user_create_failed", 500)
  }
}

export async function rawUpdateUserManagement(
  id: string,
  input: AdminUserPatch,
  headers: IncomingHttpHeaders
) {
  try {
    if (!id) throw rawCreateServiceError("user_id_required", 400)

    if (!Object.keys(input).length) {
      throw rawCreateServiceError("user_update_payload_required", 400)
    }

    await rawGetUserByIdManagement(id)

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
      await authServer.api.adminUpdateUser({
        headers: authHeaders,
        body: {
          userId: id,
          data: profile,
        },
      })
    }

    if (nextRole) {
      await authServer.api.setRole({
        headers: authHeaders,
        body: { userId: id, role: nextRole },
      })
    }

    if (nextPassword) {
      await authServer.api.setUserPassword({
        headers: authHeaders,
        body: { userId: id, newPassword: nextPassword },
      })
    }

    if (nextBanned === false) {
      await authServer.api.unbanUser({
        headers: authHeaders,
        body: { userId: id },
      })
    } else if (nextBanned === true) {
      const banExpiresIn = banExpires
        ? Math.max(1, Math.ceil((banExpires.getTime() - Date.now()) / 1000))
        : undefined

      await authServer.api.banUser({
        headers: authHeaders,
        body: {
          userId: id,
          ...(banReason ? { banReason } : {}),
          ...(banExpiresIn ? { banExpiresIn } : {}),
        },
      })
    }

    return rawGetUserByIdManagement(id)
  } catch (error) {
    if (rawIsServiceError(error)) throw error
    if (rawIsUniqueViolation(error)) {
      throw rawCreateServiceError("email_or_username_already_exists", 409)
    }
    throw rawCreateServiceError("user_update_failed", 500)
  }
}
