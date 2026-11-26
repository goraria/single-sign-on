import { eq, and, asc, count, desc, ilike, or, sql } from "drizzle-orm"
import { database } from "@/database"
import { oauthResource } from "@/database/schema"
import { adminOAuthResourceSelection, type AdminOAuthResourceListQuery, type AdminOAuthResourcePayload } from "@/schemas/admin"
import { rawAssertSupportedOAuthScopes } from "@/models/oauth-scope-revision"
import { getOAuthMetadata } from "@/utils/oauth"
import { authServer } from "@/lib/auth/server/index"
import { APIError } from "better-auth/api"
import { rawCreateServiceError, rawIsServiceError } from "@/models/index"

export function rawListEnabledOAuthDirectoryResources() {
  return database
    .select({
      identifier: oauthResource.identifier,
      disabled: oauthResource.disabled,
      metadata: oauthResource.metadata,
    })
    .from(oauthResource)
    .where(eq(oauthResource.disabled, false))
}

export async function rawListOAuthResourcesManagement(options: AdminOAuthResourceListQuery) {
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
    const application = options.application
      ? eq(adminOAuthResourceSelection.application, options.application)
      : undefined
    const where = and(search, status, application)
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
    throw rawCreateServiceError("oauth_resources_list_failed", 500)
  }
}

export async function rawGetOAuthResourceManagement(id: string) {
  return rawRequireOAuthResourceById(id)
}

export async function rawCreateOAuthResourceManagement(
  input: AdminOAuthResourcePayload,
  headers: Headers
) {
  try {
    if (input.allowedScopes)
      await rawAssertSupportedOAuthScopes(input.allowedScopes)
    const { application, ...policy } = input
    const created = await authServer.api.adminCreateOAuthResource({
      headers,
      body: {
        ...policy,
        ...(application ? { metadata: { application } } : {}),
      },
    })
    return rawGetOAuthResourceManagement(created.id)
  } catch (error) {
    if (rawIsServiceError(error)) throw error
    throw rawCreateServiceError(
      "oauth_resource_create_failed",
      error instanceof APIError && error.statusCode === 400 ? 400 : 500
    )
  }
}

export async function rawUpdateOAuthResourceManagement(
  id: string,
  input: AdminOAuthResourcePayload,
  headers: Headers
) {
  const current = await rawRequireOAuthResourceById(id)
  // Changing an audience invalidates existing grants and client links. Native
  // Better Auth does not rename identifiers through its resource update API.
  if (input.identifier !== current.identifier)
    throw rawCreateServiceError("resource_identifier_immutable", 400)
  if (input.allowedScopes) await rawAssertSupportedOAuthScopes(input.allowedScopes)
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
    await authServer.api.adminUpdateOAuthResource({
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
    return rawGetOAuthResourceManagement(id)
  } catch (error) {
    if (rawIsServiceError(error)) throw error
    throw rawCreateServiceError(
      "oauth_resource_update_failed",
      error instanceof APIError && error.statusCode === 400 ? 400 : 500
    )
  }
}

export async function rawDeleteOAuthResourceManagement(id: string, headers: Headers) {
  const current = await rawRequireOAuthResourceById(id)
  await authServer.api.adminDeleteOAuthResource({
    headers,
    params: { identifier: encodeURIComponent(current.identifier) },
  })
  return { id }
}

export async function rawRequireOAuthResourceById(id: string) {
  const [resource] = await database
    .select(adminOAuthResourceSelection)
    .from(oauthResource)
    .where(eq(oauthResource.id, id))
    .limit(1)

  if (!resource) throw rawCreateServiceError("oauth_resource_not_found", 404)
  return resource
}
