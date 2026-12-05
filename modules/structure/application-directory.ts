import { HTTPException } from "hono/http-exception";
import { parseDirectoryOrigin } from "@gorth-com/principle/modules/http/directory-origin";
import { isLoopbackUrl } from "@/utils/formatter";
import {
  oauthManagementReference,
  getOAuthMetadata,
  oauthDirectoryKeyPattern,
} from "@/utils/oauth";
import type { DirectoryClient, DirectoryResource } from "@/utils/interface";
export type DirectoryEnvironment = "local" | "production";

/** Only centrally managed registry data can establish an application's namespace. */
export function resolveCommerceClientApplication(
  client: Pick<DirectoryClient, "metadata" | "scopes" | "referenceId">,
) {
  if (client.referenceId !== oauthManagementReference) return null;
  const metadata = getOAuthMetadata(client.metadata);
  const namespace = clientNamespace(client.scopes, metadata.commerceApplication ?? metadata.application);
  return namespace && namespace !== "sso" ? namespace : null;
}

function clientNamespace(scopes: string[] | null | undefined, configured: unknown) {
  const namespaces = new Set(
    (scopes ?? []).flatMap((scope) =>
      /^([a-z][a-z0-9-]{0,63}):(?:read|write)$/.exec(scope)?.[1] ?? []
    ),
  );
  if (typeof configured === "string" && namespaces.has(configured)) return configured;
  if (configured == null && namespaces.size === 1) return [...namespaces][0];
}
function origin(value: string, environment: DirectoryEnvironment) {
  return parseDirectoryOrigin(value, {
    isLoopback: isLoopbackUrl,
    allowLoopback: environment === "local",
    requireLoopback: environment === "local",
  });
}
export function buildApplicationDirectory(
  clients: DirectoryClient[],
  resources: DirectoryResource[],
  environment: DirectoryEnvironment,
  authority: string,
  bindings: ReadonlyArray<{
    clientId: string;
    resourceId: string;
  }> = [],
  ssoClientId?: string,
) {
  const applications: Record<string, { origin: string; clientIds: string[] }> =
    {};
  const services: Record<
    string,
    {
      origin: string;
      audience: string;
      clientBindings: Record<string, string>;
      machineClientIds: string[];
    }
  > = Object.create(null);
  const clientApplications = new Map<string, string>();
  const commerceClientApplications = new Map<string, string>();
  const serviceResources = new Map<string, string>();
  const insert = (
    target: Record<string, { origin: string }>,
    key: string,
    value: { origin: string },
  ) => {
    if (Object.hasOwn(target, key) && target[key]?.origin !== value.origin)
      throw new HTTPException(503, {
        message: "ambiguous_directory_registration",
      });
  };
  for (const client of clients) {
    const meta = getOAuthMetadata(client.metadata);
    if (
      client.disabled ||
      client.referenceId !== oauthManagementReference ||
      (client.grantTypes?.length &&
        !client.grantTypes.includes("authorization_code")) ||
      (meta.environment !== "local" && meta.environment !== "production")
    )
      continue;
    // Only native app read/write scopes establish an existing application's namespace.
    // Multi-namespace clients need an explicit administrative application label.
    const key = clientNamespace(client.scopes, meta.application)
      ?? clientNamespace(client.scopes, undefined);
    if (!key || key === "sso") continue;
    // App discovery is environment-specific. A service trusts the explicit
    // client-to-audience binding, including for a client in another environment.
    clientApplications.set(client.clientId, key);
    const commerceApplication = resolveCommerceClientApplication(client);
    if (commerceApplication)
      commerceClientApplications.set(client.clientId, commerceApplication);
    if (meta.environment !== environment || !client.uri) continue;
    let registered: string;
    try {
      registered = origin(client.uri, environment);
    } catch {
      continue;
    }
    insert(applications, key, { origin: registered });
    const previous = applications[key];
    applications[key] = {
      origin: registered,
      clientIds: [
        ...new Set([...(previous?.clientIds ?? []), client.clientId]),
      ].sort(),
    };
  }
  for (const resource of resources) {
    if (resource.disabled) continue;
    const { serviceKey: key, environment: registeredEnvironment } = getOAuthMetadata(resource.metadata);
    if (typeof key !== "string" || !oauthDirectoryKeyPattern.test(key) ||
        registeredEnvironment !== environment) continue;
    let registered: string;
    try {
      registered = origin(resource.identifier, environment);
    } catch {
      continue;
    }
    if (resource.identifier !== registered) continue;
    if (Object.hasOwn(services, key))
      throw new HTTPException(503, { message: "ambiguous_directory_registration" });
    services[key] = {
      origin: registered,
      audience: registered,
      clientBindings: Object.create(null),
      machineClientIds: [],
    };
    serviceResources.set(resource.identifier, key);
  }
  const mediaDelegation = clients.some(
    (client) =>
      client.clientId === ssoClientId &&
      !client.disabled &&
      ["sso:read", "sso:write"].every((scope) =>
        client.scopes?.includes(scope),
      ),
  );
  const machineClients = new Set(
    clients
      .filter(
        (client) =>
          !client.disabled &&
          client.clientCredentialsScopes?.length &&
          client.grantTypes?.includes("client_credentials"),
      )
      .map((client) => client.clientId),
  );
  for (const binding of bindings) {
    const key = serviceResources.get(binding.resourceId);
    const service = key ? services[key] : undefined;
    if (!service) continue;
    const app =
      binding.clientId === ssoClientId
        ? key === "media" && mediaDelegation
          ? "sso"
          : undefined
        : key === "commerce"
          ? commerceClientApplications.get(binding.clientId)
          : clientApplications.get(binding.clientId);
    if (app)
      service.clientBindings[binding.clientId] = app;
    if (machineClients.has(binding.clientId))
      service.machineClientIds.push(binding.clientId);
  }
  for (const service of Object.values(services))
    service.machineClientIds.sort();
  const issuer = new URL("/auth", authority).href;
  applications.sso = { origin: new URL(authority).origin, clientIds: [] };
  return { version: 1 as const, environment, issuer, applications, services };
}
