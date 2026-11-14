import { assertSupportedOAuthScopes } from "@/services/oauth-registry"
import { getOAuthMetadata } from "@/utils/oauth"
import { and, asc, count, desc, eq, ilike, or, sql } from "drizzle-orm"
import { database } from "@/database"
import { oauthResource } from "@/database/schema"
import { getAuth } from "@/lib/auth/server/index"
import { APIError } from "better-auth/api"
import {
  adminOAuthResourceSelection,
  type AdminOAuthResourceListQuery,
  type AdminOAuthResourcePayload,
} from "@/schemas/admin"
import {
  checkOAuthResourceExists,
  createServiceError,
  isServiceError,
} from "@/services/helper"

export async function listOAuthResources(options: AdminOAuthResourceListQuery) {
  try {
    const offset = (options.page - 1) * options.limit
    const search = options.search
      ? or(
          ilike(oauthResource.name, `%${options.search}%`),
          ilike(oauthResource.identifier, `%${options.search}%`)
        )
      : undefined
    const status =
      options.status === "disabled"
        ? eq(oauthResource.disabled, true)
        : options.status === "enabled"
          ? eq(oauthResource.disabled, false)
          : undefined
    const where = and(search, status)
    const sortColumns = {
      name: oauthResource.name,
      identifier: oauthResource.identifier,
      accessTokenTtl: oauthResource.accessTokenTtl,
      state: oauthResource.disabled,
      updatedAt: oauthResource.updatedAt,
    } as const
    const sortColumn = sortColumns[options.sortBy]
    const orderBy =
      options.sortOrder === "desc" ? desc(sortColumn) : asc(sortColumn)

    const [items, totals] = await Promise.all([
      database
        .select(adminOAuthResourceSelection)
        .from(oauthResource)
        .where(where)
        .orderBy(
          options.sortBy === "updatedAt" ? sql`${orderBy} NULLS LAST` : orderBy,
          asc(oauthResource.id)
        )
        .limit(options.limit)
        .offset(offset),
      database.select({ total: count() }).from(oauthResource).where(where),
    ])

    return {
      items,
      total: totals[0]?.total ?? 0,
      page: options.page,
      limit: options.limit,
    }
  } catch {
    throw createServiceError("oauth_resources_list_failed", 500)
  }
}

export async function getOAuthResource(id: string) {
  return checkOAuthResourceExists(id)
}

export async function createOAuthResource(
  input: AdminOAuthResourcePayload,
  headers: Headers
) {
  try {
    if (input.allowedScopes)
      await assertSupportedOAuthScopes(input.allowedScopes)
    const { application, ...policy } = input
    const created = await (
      await getAuth()
    ).api.adminCreateOAuthResource({
      headers,
      body: {
        ...policy,
        ...(application ? { metadata: { application } } : {}),
      },
    })
    return getOAuthResource(created.id)
  } catch (error) {
    if (isServiceError(error)) throw error
    throw createServiceError(
      "oauth_resource_create_failed",
      error instanceof APIError && error.statusCode === 400 ? 400 : 500
    )
  }
}

export async function updateOAuthResource(
  id: string,
  input: AdminOAuthResourcePayload,
  headers: Headers
) {
  const current = await checkOAuthResourceExists(id)
  // Changing an audience invalidates existing grants and client links. Native
  // Better Auth does not rename identifiers through its resource update API.
  if (input.identifier !== current.identifier)
    throw createServiceError("resource_identifier_immutable", 400)
  if (input.allowedScopes) await assertSupportedOAuthScopes(input.allowedScopes)
  const { identifier, application, ...policy } = input
  const [registration] =
    application !== undefined
      ? await database
          .select({ metadata: oauthResource.metadata })
          .from(oauthResource)
          .where(eq(oauthResource.id, id))
          .limit(1)
      : []
  try {
    await (
      await getAuth()
    ).api.adminUpdateOAuthResource({
      headers,
      params: { identifier: encodeURIComponent(identifier) },
      body: {
        ...policy,
        ...(application !== undefined
          ? {
              metadata: {
                ...getOAuthMetadata(registration?.metadata),
                application,
              },
            }
          : {}),
      },
    })
    return getOAuthResource(id)
  } catch (error) {
    if (isServiceError(error)) throw error
    throw createServiceError(
      "oauth_resource_update_failed",
      error instanceof APIError && error.statusCode === 400 ? 400 : 500
    )
  }
}

export async function deleteOAuthResource(id: string, headers: Headers) {
  const current = await checkOAuthResourceExists(id)
  await (
    await getAuth()
  ).api.adminDeleteOAuthResource({
    headers,
    params: { identifier: encodeURIComponent(current.identifier) },
  })
  return { id }
}
