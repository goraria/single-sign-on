import { eq, and, asc, count, desc, ilike, ne, or, sql } from "drizzle-orm"
import { database } from "@/database"
import { oauthResource } from "@/database/schema"
import { adminOAuthResourceSelection, type AdminOAuthResourceListQuery } from "@/schemas/admin"
import type { AdminOAuthResourcePayload } from "@/schemas/oauth-resource"
import { rawAssertSupportedOAuthScopes } from "@/models/oauth-scope-revision"
import { getOAuthMetadata } from "@/utils/oauth"
import { authServer } from "@/lib/auth/server/index"
import { APIError } from "better-auth/api"
import { rawCreateServiceError, rawIsServiceError } from "@/models/index"
import { parseDirectoryOrigin } from "@gorth-com/principle/utils/formatter"
import { getOAuthResourceEnvironment, isLoopbackUrl } from "@/utils/formatter"

export const commerceOAuthResourcePredicate = or(
  sql`${oauthResource.metadata}->>'serviceKey' = 'commerce'`,
  and(
    sql`not (${oauthResource.metadata} ? 'serviceKey')`,
    sql`${oauthResource.metadata}->>'application' = 'commerce'`,
  ),
)

export async function rawListEnabledCommerceAudiences() {
  const resources = await database.select({ identifier: oauthResource.identifier })
    .from(oauthResource)
    .where(and(eq(oauthResource.disabled, false), commerceOAuthResourcePredicate))
  return resources.map(({ identifier }) => identifier)
}

async function rawAssertOAuthResourceServiceKeyManagement(
  input: Pick<AdminOAuthResourcePayload, "identifier" | "disabled" | "serviceKey">,
  environment: "local" | "production",
  id?: string,
) {
  if (!input.serviceKey) return
  try {
    const origin = parseDirectoryOrigin(input.identifier, {
      isLoopback: isLoopbackUrl,
      allowLoopback: environment === "local",
      requireLoopback: environment === "local",
    })
    if (origin !== input.identifier) throw new Error("invalid_origin")
  } catch {
    throw rawCreateServiceError("invalid_service_resource_origin", 400)
  }
  if (input.disabled) return
  const [duplicate] = await database
    .select({ id: oauthResource.id })
    .from(oauthResource)
    .where(and(
      eq(oauthResource.disabled, false),
      eq(adminOAuthResourceSelection.serviceKey, input.serviceKey),
      eq(adminOAuthResourceSelection.environment, environment),
      id ? ne(oauthResource.id, id) : undefined,
    ))
    .limit(1)
  if (duplicate) throw rawCreateServiceError("duplicate_service_key", 409)
}

export function rawListEnabledOAuthDirectoryResources() {
  return database
    .select({
      identifier: oauthResource.identifier,
      allowedScopes: oauthResource.allowedScopes,
      dpopBoundAccessTokensRequired: oauthResource.dpopBoundAccessTokensRequired,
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
          ilike(oauthResource.identifier, `%${options.search}%`),
          ilike(adminOAuthResourceSelection.application, `%${options.search}%`)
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
      database
        .select({
          total: count(),
          enabled: count(sql`case when ${oauthResource.disabled} = false then 1 end`),
          restricted: count(oauthResource.allowedScopes),
          dpop: count(sql`case when ${oauthResource.dpopBoundAccessTokensRequired} then 1 end`),
        })
        .from(oauthResource)
        .where(where),
    ])

    return {
      items,
      ...totals[0],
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
    const { application, environment, description, serviceKey, ...policy } = input
    const serviceEnvironment = getOAuthResourceEnvironment({ identifier: input.identifier, environment: environment ?? null })
    await rawAssertOAuthResourceServiceKeyManagement(input, serviceEnvironment)
    const metadata = {
      ...(application !== undefined ? { application } : {}),
      ...(environment !== undefined || serviceKey ? { environment: serviceEnvironment } : {}),
      ...(description !== undefined ? { description } : {}),
      ...(serviceKey !== undefined ? { serviceKey } : {}),
    }
    const created = await authServer.api.adminCreateOAuthResource({
      headers,
      body: {
        ...policy,
        ...(Object.keys(metadata).length ? { metadata } : {}),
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
  const { identifier, application, environment, description, serviceKey, ...policy } = input
  const effectiveKey = serviceKey === undefined ? current.serviceKey : serviceKey
  const serviceEnvironment = getOAuthResourceEnvironment({
    identifier,
    environment: environment ?? current.environment,
  })
  await rawAssertOAuthResourceServiceKeyManagement(
    { identifier, disabled: input.disabled, serviceKey: effectiveKey },
    serviceEnvironment,
    id,
  )
  const metadata = {
    ...(application !== undefined ? { application } : {}),
    ...(environment !== undefined || effectiveKey ? { environment: serviceEnvironment } : {}),
    ...(description !== undefined ? { description } : {}),
    ...(serviceKey !== undefined ? { serviceKey } : {}),
  }
  const updatesMetadata = Object.keys(metadata).length > 0
  const [registration] =
    updatesMetadata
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
        ...(updatesMetadata
          ? {
              metadata: {
                ...getOAuthMetadata(registration?.metadata),
                ...metadata,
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
