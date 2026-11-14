import { assertSupportedOAuthScopes } from "@/services/oauth-registry"
import { getOAuthMetadata } from "@/utils/oauth"
import { and, asc, count, desc, eq, ilike, isNull, or, sql } from "drizzle-orm"
import { database } from "@/database"
import { oauthClient } from "@/database/schema"
import { getAuth } from "@/lib/auth/server/index"
import { withRequestedOAuthClientId } from "@/utils/oauth-client-credentials"
import { formatSsoApplication } from "@/utils/server/formatter"
import {
  adminSsoApplicationSelection,
  type AdminSsoApplicationListQuery,
  type AdminSsoApplicationPatch,
  type AdminSsoApplicationPayload,
} from "@/schemas/admin"
import {
  checkSsoApplicationExists,
  createServiceError,
  isServiceError,
} from "@/services/helper"
import { assertOAuthClientEnvironment } from "@/schemas/oauth-client-policy"

export async function listSsoApplications(
  options: AdminSsoApplicationListQuery
) {
  try {
    const offset = (options.page - 1) * options.limit
    const search = options.search
      ? or(
          ilike(oauthClient.name, `%${options.search}%`),
          ilike(oauthClient.clientId, `%${options.search}%`)
        )
      : undefined
    const status =
      options.status === "disabled"
        ? eq(oauthClient.disabled, true)
        : options.status === "enabled"
          ? or(eq(oauthClient.disabled, false), isNull(oauthClient.disabled))
          : undefined
    const where = and(search, status)
    const sortColumns = {
      name: oauthClient.name,
      clientId: oauthClient.clientId,
      homepageUrl: oauthClient.uri,
      state: oauthClient.disabled,
      updatedAt: oauthClient.updatedAt,
    } as const
    const sortColumn = sortColumns[options.sortBy]
    const orderBy =
      options.sortOrder === "desc" ? desc(sortColumn) : asc(sortColumn)

    const [applications, totals] = await Promise.all([
      database
        .select(adminSsoApplicationSelection)
        .from(oauthClient)
        .where(where)
        .orderBy(
          options.sortBy === "updatedAt" ? sql`${orderBy} NULLS LAST` : orderBy,
          asc(oauthClient.id)
        )
        .limit(options.limit)
        .offset(offset),
      database.select({ total: count() }).from(oauthClient).where(where),
    ])

    return {
      items: applications.map(formatSsoApplication),
      total: totals[0]?.total ?? 0,
      page: options.page,
      limit: options.limit,
    }
  } catch (error) {
    if (isServiceError(error)) throw error
    throw createServiceError("sso_applications_list_failed", 500)
  }
}

export async function getSsoApplication(id: string) {
  try {
    if (!id) throw createServiceError("sso_application_id_required", 400)

    const application = await checkSsoApplicationExists(id)

    return formatSsoApplication(application)
  } catch (error) {
    if (isServiceError(error)) throw error
    throw createServiceError("sso_application_read_failed", 500)
  }
}

export async function createSsoApplication(
  input: AdminSsoApplicationPayload,
  headers: Headers
) {
  assertOAuthClientEnvironment(input)
  await assertSupportedOAuthScopes([
    ...input.scopes,
    ...(input.clientCredentialsScopes ?? []),
  ])
  const created = await withRequestedOAuthClientId(input.clientId, async () =>
    (await getAuth()).api.adminCreateOAuthClient({
      headers,
      body: {
        redirect_uris: input.redirectUris,
        ...(input.backchannelLogoutUri
          ? {
              backchannel_logout_uri: input.backchannelLogoutUri,
              backchannel_logout_session_required: true,
            }
          : {}),
        ...(input.clientCredentialsScopes?.length
          ? { client_credentials_scopes: input.clientCredentialsScopes }
          : {}),
        scope: input.scopes.join(" "),
        client_name: input.name,
        ...(input.homepageUrl ? { client_uri: input.homepageUrl } : {}),
        ...(input.icon ? { logo_uri: input.icon } : {}),
        ...(input.postLogoutRedirectUris?.length
          ? { post_logout_redirect_uris: input.postLogoutRedirectUris }
          : {}),
        token_endpoint_auth_method: input.tokenEndpointAuthMethod,
        grant_types: input.grantTypes,
        response_types: input.responseTypes,
        skip_consent: input.skipConsent,
        enable_end_session: true,
        require_pkce: input.requirePKCE,
        metadata: {
          description: input.description ?? null,
          commerceApplication: input.commerceApplication ?? null,
          environment: input.environment ?? "production",
        },
      },
    })
  )

  const [application] = await database
    .update(oauthClient)
    .set({
      disabled: input.disabled,
      public: input.tokenEndpointAuthMethod === "none",
      updatedAt: new Date(),
    })
    .where(eq(oauthClient.clientId, created.client_id))
    .returning()

  if (!application) {
    throw createServiceError("sso_application_create_failed", 500)
  }

  return {
    ...formatSsoApplication(application),
    ...(created.client_secret ? { clientSecret: created.client_secret } : {}),
  }
}

export async function updateSsoApplication(
  id: string,
  input: AdminSsoApplicationPatch,
  headers: Headers
) {
  if (!id) throw createServiceError("sso_application_id_required", 400)

  const current = await checkSsoApplicationExists(id)

  if (input.clientId && input.clientId !== current.clientId) {
    throw createServiceError("client_id_immutable", 400)
  }

  const currentTokenEndpointAuthMethod =
    current.tokenEndpointAuthMethod ??
    (current.public ? "none" : "client_secret_basic")
  const currentRequirePKCE = current.requirePKCE ?? true

  if (
    input.tokenEndpointAuthMethod !== undefined &&
    input.tokenEndpointAuthMethod !== currentTokenEndpointAuthMethod
  ) {
    throw createServiceError("token_endpoint_auth_method_immutable", 400)
  }

  if (
    input.requirePKCE !== undefined &&
    input.requirePKCE !== currentRequirePKCE
  ) {
    throw createServiceError("require_pkce_immutable", 400)
  }

  const metadata = getOAuthMetadata(current.metadata)
  assertOAuthClientEnvironment({
    ...current,
    homepageUrl: current.uri,
    ...input,
    environment:
      input.environment ??
      (metadata.environment === "local" ? "local" : "production"),
  })
  // Sending an unchanged machine ceiling must not require master privileges
  // merely to edit a client's homepage. Changes still go through native checks.
  const machineScopesChanged =
    input.clientCredentialsScopes !== undefined &&
    JSON.stringify([...input.clientCredentialsScopes].sort()) !==
      JSON.stringify([...(current.clientCredentialsScopes ?? [])].sort())
  await assertSupportedOAuthScopes([
    ...(input.scopes ?? []),
    ...(input.clientCredentialsScopes ?? []),
  ])
  await (
    await getAuth()
  ).api.adminUpdateOAuthClient({
    headers,
    body: {
      client_id: current.clientId,
      update: {
        ...(input.backchannelLogoutUri !== undefined
          ? { backchannel_logout_uri: input.backchannelLogoutUri || undefined }
          : {}),
        ...(machineScopesChanged
          ? { client_credentials_scopes: input.clientCredentialsScopes }
          : {}),
        ...(input.disabled !== undefined ? { disabled: input.disabled } : {}),
        ...(input.redirectUris ? { redirect_uris: input.redirectUris } : {}),
        ...(input.scopes ? { scope: input.scopes.join(" ") } : {}),
        ...(input.name ? { client_name: input.name } : {}),
        ...(input.homepageUrl ? { client_uri: input.homepageUrl } : {}),
        ...(input.icon ? { logo_uri: input.icon } : {}),
        ...(input.postLogoutRedirectUris?.length
          ? { post_logout_redirect_uris: input.postLogoutRedirectUris }
          : {}),
        ...(input.grantTypes ? { grant_types: input.grantTypes } : {}),
        ...(input.responseTypes ? { response_types: input.responseTypes } : {}),
        ...(input.skipConsent !== undefined
          ? { skip_consent: input.skipConsent }
          : {}),
        ...(input.description !== undefined ||
        input.environment !== undefined ||
        input.commerceApplication !== undefined
          ? {
              metadata: {
                ...metadata,
                ...(input.commerceApplication !== undefined
                  ? { commerceApplication: input.commerceApplication }
                  : {}),
                ...(input.description !== undefined
                  ? { description: input.description }
                  : {}),
                ...(input.environment !== undefined
                  ? { environment: input.environment }
                  : {}),
              },
            }
          : {}),
      },
    },
  })

  const [application] = await database
    .update(oauthClient)
    .set({
      ...(input.backchannelLogoutUri === null
        ? { backchannelLogoutUri: null }
        : {}),
      ...(input.homepageUrl === null ? { uri: null } : {}),
      ...(input.icon === null ? { icon: null } : {}),
      ...(input.postLogoutRedirectUris?.length === 0
        ? { postLogoutRedirectUris: [] }
        : {}),
      ...(input.disabled !== undefined ? { disabled: input.disabled } : {}),
      updatedAt: new Date(),
    })
    .where(eq(oauthClient.id, id))
    .returning()

  if (!application) {
    throw createServiceError("sso_application_update_failed", 500)
  }

  return formatSsoApplication(application)
}

export async function deleteSsoApplication(id: string, headers: Headers) {
  const application = await checkSsoApplicationExists(id)
  await (
    await getAuth()
  ).api.deleteOAuthClient({
    headers,
    body: { client_id: application.clientId },
  })
  return { id }
}
