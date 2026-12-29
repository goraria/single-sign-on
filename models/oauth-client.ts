import { eq, and, isNull, or, asc, count, desc, ilike, sql } from "drizzle-orm"
import { database } from "@/database"
import { oauthClient, oauthBinding } from "@/database/schema"
import { adminSsoApplicationSelection, type AdminSsoApplicationListQuery, type AdminSsoApplicationPatch, type AdminSsoApplicationPayload, adminResponseTypeListSchema } from "@/schemas/admin"
import { oauthManagementReference, getOAuthMetadata } from "@/utils/oauth"
import { normalizeOrigin, normalizeUrl, formatSsoApplication } from "@/utils/formatter"
import { type OAuthClientRedirectPurpose } from "@/schemas/sso"
import { type SsoApplicationContext } from "@/utils/interface"
import { rawAssertSupportedOAuthScopes } from "@/models/oauth-scope-revision"
import { authServer } from "@/lib/auth/server/index"
import { withRequestedOAuthClientId } from "@/modules/structure/client-credentials"
import { rawCreateServiceError, rawIsServiceError } from "@/models/index"
import { assertOAuthClientEnvironment } from "@/schemas/oauth-client-policy"
import "server-only"

// Reuse one registry snapshot within a request, never across requests/revocations.
const originQueries = new WeakMap<Request, Promise<string[]>>()

const enabledClient = () =>
  or(eq(oauthClient.disabled, false), isNull(oauthClient.disabled))

export function rawListEnabledOAuthDirectoryClients() {
  return database
    .select({
      clientId: oauthClient.clientId,
      uri: oauthClient.uri,
      disabled: oauthClient.disabled,
      referenceId: oauthClient.referenceId,
      scopes: oauthClient.scopes,
      grantTypes: oauthClient.grantTypes,
      clientCredentialsScopes: oauthClient.clientCredentialsScopes,
      metadata: oauthClient.metadata,
    })
    .from(oauthClient)
    .where(enabledClient())
}

export async function rawAdoptOAuthClientManagement(id: string) {
  await rawRequireOAuthClientById(id)
  // Better Auth has no ownership-transfer endpoint. Only the audited, master-
  // guarded gateway calls this explicit transfer; no credentials/policies change.
  await database
    .update(oauthClient)
    .set({
      userId: null,
      referenceId: oauthManagementReference,
      updatedAt: new Date(),
    })
    .where(eq(oauthClient.id, id))
  return { id }
}

export async function rawIsOAuthClientRedirectAllowed(
  value: string,
  purpose: OAuthClientRedirectPurpose
) {
  const target = normalizeUrl(value)
  if (!target) return false

  const clients = await database
    .select({
      disabled: oauthClient.disabled,
      redirectUris: oauthClient.redirectUris,
      postLogoutRedirectUris: oauthClient.postLogoutRedirectUris,
    })
    .from(oauthClient)
    .where(enabledClient())

  const targetUrl = new URL(target)

  return clients.some((client) => {
    if (client.disabled) return false

    const registeredUrls = [
      ...client.redirectUris,
      ...(client.postLogoutRedirectUris ?? []),
    ]
      .map(normalizeUrl)
      .filter((url): url is string => Boolean(url))

    if (purpose === "origin") {
      return registeredUrls.some(
        (registeredUrl) => new URL(registeredUrl).origin === targetUrl.origin
      )
    }

    return (client.postLogoutRedirectUris ?? [])
      .map(normalizeUrl)
      .includes(target)
  })
}

async function loadOAuthClientOrigins() {
  const clients = await database
    .select({
      disabled: oauthClient.disabled,
      referenceId: oauthClient.referenceId,
      uri: oauthClient.uri,
      redirectUris: oauthClient.redirectUris,
      postLogoutRedirectUris: oauthClient.postLogoutRedirectUris,
    })
    .from(oauthClient)
    .where(
      and(
        enabledClient(),
        eq(oauthClient.referenceId, oauthManagementReference)
      )
    )

  const databaseOrigins = clients
    .filter(
      (client) =>
        !client.disabled && client.referenceId === oauthManagementReference
    )
    .flatMap((client) => [
      client.uri,
      ...client.redirectUris,
      ...(client.postLogoutRedirectUris ?? []),
    ])
    .map(normalizeOrigin)
    .filter((origin): origin is string => Boolean(origin))

  return databaseOrigins
}

export async function rawGetOAuthClientOrigins(
  baseOrigins: string[] = [],
  request?: Request
) {
  let pending = request ? originQueries.get(request) : undefined
  if (!pending) {
    pending = loadOAuthClientOrigins()
    if (request) originQueries.set(request, pending)
  }
  try {
    return Array.from(new Set([...baseOrigins, ...(await pending)]))
  } catch (error) {
    if (request) originQueries.delete(request)
    throw error
  }
}

export async function rawGetSsoApplicationContext(
  clientId: string
): Promise<SsoApplicationContext | null> {
  const [application] = await database
    .select({
      id: oauthClient.clientId,
      name: oauthClient.name,
      homepageUrl: oauthClient.uri,
    })
    .from(oauthClient)
    .where(eq(oauthClient.clientId, clientId))
    .limit(1)

  if (!application) return null

  return {
    id: application.id,
    name: application.name ?? application.id,
    homepageUrl: application.homepageUrl,
  }
}

export async function rawListSsoApplicationsManagement(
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
      database
        .select({
          total: count(),
          enabled: count(sql`case when ${enabledClient()} then 1 end`),
          publicClients: count(sql`case when ${oauthClient.public} then 1 end`),
          pkce: count(sql`case when ${oauthClient.requirePKCE} is not false then 1 end`),
        })
        .from(oauthClient)
        .where(where),
    ])

    return {
      items: applications.map(formatSsoApplication),
      ...totals[0],
      page: options.page,
      limit: options.limit,
    }
  } catch (error) {
    if (rawIsServiceError(error)) throw error
    throw rawCreateServiceError("sso_applications_list_failed", 500)
  }
}

export async function rawGetSsoApplicationManagement(id: string) {
  try {
    if (!id) throw rawCreateServiceError("sso_application_id_required", 400)

    const application = await rawRequireOAuthClientById(id)

    return formatSsoApplication(application)
  } catch (error) {
    if (rawIsServiceError(error)) throw error
    throw rawCreateServiceError("sso_application_read_failed", 500)
  }
}

export async function rawCreateSsoApplicationManagement(
  input: AdminSsoApplicationPayload,
  headers: Headers
) {
  assertOAuthClientEnvironment(input)
  await rawAssertSupportedOAuthScopes([
    ...input.scopes,
    ...(input.clientCredentialsScopes ?? []),
  ])
  const created = await withRequestedOAuthClientId(input.clientId, async () =>
    authServer.api.adminCreateOAuthClient({
      headers,
      body: {
        ...(input.redirectUris.length
          ? { redirect_uris: input.redirectUris }
          : {}),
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
    throw rawCreateServiceError("sso_application_create_failed", 500)
  }

  return {
    ...formatSsoApplication(application),
    ...(created.client_secret ? { clientSecret: created.client_secret } : {}),
  }
}

export async function rawUpdateSsoApplicationManagement(
  id: string,
  input: AdminSsoApplicationPatch,
  headers: Headers
) {
  if (!id) throw rawCreateServiceError("sso_application_id_required", 400)

  const current = await rawRequireOAuthClientById(id)

  if (input.clientId && input.clientId !== current.clientId) {
    throw rawCreateServiceError("client_id_immutable", 400)
  }

  const currentTokenEndpointAuthMethod =
    current.tokenEndpointAuthMethod ??
    (current.public ? "none" : "client_secret_basic")
  const currentRequirePKCE = current.requirePKCE ?? true

  if (
    input.tokenEndpointAuthMethod !== undefined &&
    input.tokenEndpointAuthMethod !== currentTokenEndpointAuthMethod
  ) {
    throw rawCreateServiceError("token_endpoint_auth_method_immutable", 400)
  }

  if (
    input.requirePKCE !== undefined &&
    input.requirePKCE !== currentRequirePKCE
  ) {
    throw rawCreateServiceError("require_pkce_immutable", 400)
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
  // Send machine scopes only when they change so ordinary edits keep the
  // existing ceiling. Changes still go through native validation.
  const machineScopesChanged =
    input.clientCredentialsScopes !== undefined &&
    JSON.stringify([...input.clientCredentialsScopes].sort()) !==
      JSON.stringify([...(current.clientCredentialsScopes ?? [])].sort())
  await rawAssertSupportedOAuthScopes([
    ...(input.scopes ?? []),
    ...(input.clientCredentialsScopes ?? []),
  ])
  await authServer.api.adminUpdateOAuthClient({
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
        ...(input.redirectUris?.length ? { redirect_uris: input.redirectUris } : {}),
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
    throw rawCreateServiceError("sso_application_update_failed", 500)
  }

  return formatSsoApplication(application)
}

export async function rawDeleteSsoApplicationManagement(id: string, headers: Headers) {
  const application = await rawRequireOAuthClientById(id)
  await authServer.api.deleteOAuthClient({
    headers,
    body: { client_id: application.clientId },
  })
  return { id }
}

export async function rawRotateSsoApplicationCredentialManagement(
  id: string,
  headers: Headers
) {
  const current = await rawRequireOAuthClientById(id)
  const metadata = getOAuthMetadata(current.metadata)
  const replacingPost = current.tokenEndpointAuthMethod === "client_secret_post"
  if (
    current.referenceId !== oauthManagementReference ||
    current.public ||
    (!replacingPost &&
      current.tokenEndpointAuthMethod !== "client_secret_basic")
  )
    throw rawCreateServiceError("managed_confidential_client_required", 403)
  const [credential] = await database
    .select({
      present: sql<boolean>`${oauthClient.clientSecret} IS NOT NULL AND ${oauthClient.clientSecret}<>''`,
    })
    .from(oauthClient)
    .where(eq(oauthClient.id, id))
    .limit(1)
  if (!credential) throw rawCreateServiceError("client_not_found", 404)
  if (credential.present && !replacingPost) {
    const result = await authServer.api.rotateClientSecret({
      headers,
      body: { client_id: current.clientId },
    })
    return {
      id,
      clientId: result.client_id,
      clientSecret: result.client_secret,
    }
  }
  // Register a disabled draft through the provider. Never invent a secret/hash
  // to make a registry draft look like an already provisioned OAuth client.
  if (!replacingPost && !current.disabled)
    throw rawCreateServiceError("disable_unprovisioned_client_first", 409)
  if (
    !replacingPost &&
    ((current.clientId !== "gorth-media-storage" &&
      metadata.registryDraft !== true) ||
      current.grantTypes?.length !== 1 ||
      current.grantTypes[0] !== "client_credentials")
  )
    throw rawCreateServiceError("native_machine_registration_draft_required", 409)
  const responseTypes = adminResponseTypeListSchema.safeParse(
    current.responseTypes ?? []
  )
  if (!responseTypes.success)
    throw rawCreateServiceError("unsupported_client_response_type", 400)
  const links = await database
    .select({ identifier: oauthBinding.resourceId })
    .from(oauthBinding)
    .where(eq(oauthBinding.clientId, current.clientId))
  const claimed = await database
    .update(oauthClient)
    .set({
      metadata: sql`coalesce(${oauthClient.metadata},'{}'::jsonb)||'{"credentialProvisioning":true}'::jsonb`,
    })
    .where(
      and(
        eq(oauthClient.id, id),
        ...(!replacingPost
          ? [eq(oauthClient.disabled, true), isNull(oauthClient.clientSecret)]
          : []),
        sql`coalesce(${oauthClient.metadata}->>'credentialProvisioning','false')<>'true'`
      )
    )
    .returning({ id: oauthClient.id })
  if (!claimed.length)
    throw rawCreateServiceError("credential_provisioning_in_progress", 409)
  let created:
    Awaited<ReturnType<typeof authServer.api.adminCreateOAuthClient>> | undefined
  try {
    created = await authServer.api.adminCreateOAuthClient({
      headers,
      body: {
        client_name: current.name ?? current.clientId,
        token_endpoint_auth_method: "client_secret_basic",
        grant_types: current.grantTypes ?? ["client_credentials"],
        response_types: responseTypes.data,
        scope: (current.scopes ?? []).join(" "),
        client_credentials_scopes: current.clientCredentialsScopes,
        resources: links.map((r) => r.identifier),
        require_pkce: current.requirePKCE ?? true,
        ...(current.uri ? { client_uri: current.uri } : {}),
        ...(current.icon ? { logo_uri: current.icon } : {}),
        ...(current.postLogoutRedirectUris?.length
          ? { post_logout_redirect_uris: current.postLogoutRedirectUris }
          : {}),
        ...(current.backchannelLogoutUri
          ? {
              backchannel_logout_uri: current.backchannelLogoutUri,
              backchannel_logout_session_required: true,
            }
          : {}),
        ...(current.redirectUris.length
          ? { redirect_uris: current.redirectUris }
          : {}),
        metadata: {
          ...metadata,
          credentialProvisioning: false,
          registryRole:
            typeof metadata.registryRole === "string"
              ? metadata.registryRole
              : current.clientId,
        },
      },
    })
    const [registered] = await database
      .update(oauthClient)
      .set({ disabled: true })
      .where(eq(oauthClient.clientId, created.client_id))
      .returning({ id: oauthClient.id })
    if (!registered || !created.client_secret)
      throw rawCreateServiceError("credential_provisioning_failed", 503)
    // Never change a registered Post client's auth method/secret in place.
    // Keep it working until the operator configures and verifies the Basic replacement.
    if (replacingPost) {
      await database
        .update(oauthClient)
        .set({
          metadata: sql`${oauthClient.metadata}-'credentialProvisioning'`,
        })
        .where(eq(oauthClient.id, id))
    } else {
      await authServer.api.deleteOAuthClient({
        headers,
        body: { client_id: current.clientId },
      })
    }
    return {
      id: registered.id,
      clientId: created.client_id,
      clientSecret: created.client_secret,
    }
  } catch (error) {
    if (created)
      await authServer.api
        .deleteOAuthClient({ headers, body: { client_id: created.client_id } })
        .catch(() => undefined)
    await database
      .update(oauthClient)
      .set({ metadata: sql`${oauthClient.metadata}-'credentialProvisioning'` })
      .where(eq(oauthClient.id, id))
    throw error
  }
}

export async function rawRequireOAuthClientById(id: string) {
  const [application] = await database
    .select(adminSsoApplicationSelection)
    .from(oauthClient)
    .where(eq(oauthClient.id, id))
    .limit(1)

  if (!application) {
    throw rawCreateServiceError("sso_application_not_found", 404)
  }

  return application
}
