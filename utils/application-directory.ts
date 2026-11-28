import { HTTPException } from "hono/http-exception"
import { isLoopbackUrl } from "@/utils/formatter"
import {
  oauthManagementReference,
  getOAuthMetadata,
  ssoMediaClientId,
} from "@/utils/oauth"
import type { DirectoryClient, DirectoryResource } from "@/utils/interface"
export type DirectoryEnvironment = "local" | "production"

/** Only centrally managed registry data can establish an application's namespace. */
export function resolveCommerceClientApplication(
  client: Pick<DirectoryClient, "metadata" | "scopes" | "referenceId">
) {
  if (client.referenceId !== oauthManagementReference) return null
  const metadata = getOAuthMetadata(client.metadata)
  const candidates = (["marketplace", "restaurant"] as const).filter((app) =>
    client.scopes?.some(
      (scope) => scope === `${app}:read` || scope === `${app}:write`
    )
  )
  const explicit = metadata.commerceApplication ?? metadata.application
  if (explicit !== undefined && explicit !== null)
    return candidates.find((app) => app === explicit) ?? null
  return candidates.length === 1 ? candidates[0]! : null
}

const serviceKeys: Record<string, string> = {
  "shared-notification-center": "notify",
  "shared-resource-interaction": "resource",
  "shared-discovery-engine": "discovery",
  "shared-payment-gateway": "payment",
  "shared-billing-subscription": "billing",
  "shared-media-storage": "media",
  "shared-insight-governance": "insight",
  commerce: "commerce",
}
function origin(value: string, environment: DirectoryEnvironment) {
  const url = new URL(value)
  const local = isLoopbackUrl(url)
  if (
    url.username ||
    url.password ||
    url.search ||
    url.hash ||
    url.pathname !== "/" ||
    local !== (environment === "local") ||
    (url.protocol !== "https:" && !(local && url.protocol === "http:")) ||
    (!local && /^(?:\d+\.\d+\.\d+\.\d+|\[)/.test(url.hostname))
  )
    throw new Error("invalid_directory_origin")
  return url.origin
}
export function buildApplicationDirectory(
  clients: DirectoryClient[],
  resources: DirectoryResource[],
  environment: DirectoryEnvironment,
  authority: string,
  bindings: ReadonlyArray<{
    clientId: string
    resourceId: string
    metadata?: unknown
  }> = []
) {
  const applications: Record<string, { origin: string; clientIds: string[] }> =
    {}
  const services: Record<string, {
    origin: string
    audience: string
    clientBindings: Record<string, string>
    machineClientIds: string[]
  }> = {}
  const clientApplications = new Map<string, string>()
  const serviceResources = new Map<string, string>()
  const insert = (
    target: Record<string, { origin: string }>,
    key: string,
    value: { origin: string }
  ) => {
    if (Object.hasOwn(target, key) && target[key]?.origin !== value.origin)
      throw new HTTPException(503, {
        message: "ambiguous_directory_registration",
      })
  }
  for (const client of clients) {
    const meta = getOAuthMetadata(client.metadata)
    if (
      client.disabled ||
      client.referenceId !== oauthManagementReference ||
      meta.environment !== environment ||
      !client.uri
    )
      continue
    // Only native app read/write scopes establish an existing application's namespace.
    // Multi-namespace clients need an explicit administrative application label.
    const namespaces = [
      ...new Set(
        (client.scopes ?? []).flatMap(
          (scope) => /^([a-z][a-z0-9-]*):(?:read|write)$/.exec(scope)?.[1] ?? []
        )
      ),
    ]
    const key =
      typeof meta.application === "string" &&
      namespaces.includes(meta.application)
        ? meta.application
        : namespaces.length === 1
          ? namespaces[0]
          : undefined
    if (!key || key === "sso" || !/^[a-z][a-z0-9-]{0,63}$/.test(key)) continue
    let registered: string
    try {
      registered = origin(client.uri, environment)
    } catch {
      continue
    }
    insert(applications, key, { origin: registered })
    const previous = applications[key]
    applications[key] = {
      origin: registered,
      clientIds: [
        ...new Set([...(previous?.clientIds ?? []), client.clientId]),
      ].sort(),
    }
    clientApplications.set(client.clientId, key)
  }
  for (const resource of resources) {
    if (resource.disabled) continue
    const application = String(getOAuthMetadata(resource.metadata).application)
    const key = Object.hasOwn(serviceKeys, application)
      ? serviceKeys[application]
      : undefined
    if (!key) continue
    let registered: string
    try {
      registered = origin(resource.identifier, environment)
    } catch {
      continue
    }
    insert(services, key, { origin: registered })
    services[key] = {
      origin: registered,
      audience: registered,
      clientBindings: Object.create(null),
      machineClientIds: [],
    }
    serviceResources.set(resource.identifier, key)
  }
  const mediaDelegation = clients.some((client) =>
    client.clientId === ssoMediaClientId &&
    !client.disabled &&
    ["sso:read", "sso:write"].every((scope) => client.scopes?.includes(scope))
  )
  const machineClients = new Set(
    clients.filter((client) => !client.disabled && client.clientCredentialsScopes?.length)
      .map((client) => client.clientId)
  )
  const localChatClients = new Set(
    clients
      .filter((client) =>
        !client.disabled &&
        client.referenceId === oauthManagementReference &&
        getOAuthMetadata(client.metadata).environment === "local" &&
        client.scopes?.includes("chat:read")
      )
      .map((client) => client.clientId)
  )
  for (const binding of bindings) {
    const key = serviceResources.get(binding.resourceId)
    const service = key ? services[key] : undefined
    if (!service) continue
    const app = binding.clientId === ssoMediaClientId
      ? key === "media" && mediaDelegation ? "sso" : undefined
      : clientApplications.get(binding.clientId)
    if (app && (key !== "commerce" || app === "marketplace" || app === "restaurant"))
      service.clientBindings[binding.clientId] = app
    if (
      environment === "production" &&
      key === "notify" &&
      getOAuthMetadata(binding.metadata).allowLocalChatNotify === true &&
      localChatClients.has(binding.clientId)
    )
      service.clientBindings[binding.clientId] = "chat"
    if (machineClients.has(binding.clientId))
      service.machineClientIds.push(binding.clientId)
  }
  for (const service of Object.values(services)) service.machineClientIds.sort()
  const issuer = new URL("/auth", authority).href
  applications.sso = { origin: new URL(authority).origin, clientIds: [] }
  return { version: 1 as const, environment, issuer, applications, services }
}
