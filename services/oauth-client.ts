import { oauthManagementReference } from "@/utils/oauth"
import { and, eq, isNull, or } from "drizzle-orm"

import { database } from "@/database"
import { oauthClient } from "@/database/schema"
import { normalizeOrigin, normalizeUrl } from "@/utils/url"
import { type OAuthClientRedirectPurpose } from "@/schemas/sso"

export interface SsoApplicationContext {
  id: string
  name: string
  homepageUrl: string | null
}

// Reuse one registry snapshot within a request, never across requests/revocations.
const originQueries = new WeakMap<Request, Promise<string[]>>()
const enabledClient = () =>
  or(eq(oauthClient.disabled, false), isNull(oauthClient.disabled))

export async function isOAuthClientRedirectAllowed(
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

export async function getOAuthClientOrigins(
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

export async function getSsoApplicationContext(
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
