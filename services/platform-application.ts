import "server-only";

import { encodeBasicCredentials } from "better-auth/oauth2";
import { isAPIError } from "better-auth/api";
import { createFetcher as createTransport } from "@gorth-com/structure/utils/requester";
import { isResourceServerOrigin } from "@gorth-com/principle/utils/formatter";
import type z from "@gorth-com/structure/cores/zod";
import { authServer } from "@/lib/auth/server";
import { rawRequireOAuthResourceById } from "@/models/oauth-resource";
import { rawGetApplicationDirectory } from "@/services/application-directory";
import { rawRequireOAuthClientById } from "@/models/oauth-client";
import { rawCreateServiceError } from "@/models";
import { platformApplicationListSchema, platformBindingsSchema, type platformApplicationChangeSchema } from "@/schemas/platform-application";
import { fetchPlatformService, platformServiceResponseLimit } from "@/modules/principle/platform-service-transport";
import { betterAuthUrl, isDevelopment, oauthClientId, oauthClientSecret } from "@/utils/environment";

const serviceTransport = createTransport({
  cache: "no-store",
  credentials: "omit",
  redirect: "error",
  timeout: 5_000,
  maxResponseBytes: platformServiceResponseLimit,
});

type Change = z.infer<typeof platformApplicationChangeSchema>;

async function requestPlatformApplications(
  target: URL,
  change?: Change | z.infer<typeof platformBindingsSchema>,
) {
  const scope = change ? "service:sso:write" : "service:sso:read";
  if (!betterAuthUrl || !oauthClientId || !oauthClientSecret)
    throw rawCreateServiceError("platform_application_credentials_missing", 422);

  const body = { grant_type: "client_credentials", resource: target.origin, scope };
  const token = await authServer.api.oauth2Token({
    asResponse: false,
    request: new Request(new URL("/auth/oauth2/token", betterAuthUrl), {
      method: "POST",
      headers: {
        authorization: encodeBasicCredentials(oauthClientId, oauthClientSecret),
      },
      body: new URLSearchParams(body),
    }),
    body,
  }).catch((error: unknown) => {
    if (isAPIError(error) && error.statusCode < 500)
      throw rawCreateServiceError("platform_application_token_rejected", 403);
    throw rawCreateServiceError("platform_application_token_unavailable", 503);
  });
  if (!token.access_token || token.token_type?.toLowerCase() !== "bearer")
    throw rawCreateServiceError("platform_application_token_rejected", 403);

  const response = await serviceTransport({
    url: new URL("/internal/platform-application", target),
    method: !change ? "GET" : "bindings" in change ? "POST" : "PATCH",
    ...(target.protocol === "https:" ? { customFetchImpl: fetchPlatformService } : {}),
    headers: {
      authorization: `Bearer ${token.access_token}`,
      ...(change ? { "content-type": "application/json" } : {}),
    },
    ...(change ? { body: JSON.stringify(change) } : {}),
  }).catch(() => {
    throw rawCreateServiceError("platform_application_service_unavailable", 502);
  });
  if (response.status === 404 && change && "id" in change)
    throw rawCreateServiceError("platform_application_conflict", 409);
  if (response.status === 404 || response.status === 405)
    throw rawCreateServiceError("platform_application_not_supported", 404);
  if (response.status === 401 || response.status === 403)
    throw rawCreateServiceError("platform_application_service_forbidden", 403);
  if (response.status === 409)
    throw rawCreateServiceError("platform_application_conflict", 409);
  if (response.status === 400 || response.status === 422)
    throw rawCreateServiceError("platform_application_invalid_change", 422);
  if (!response.ok)
    throw rawCreateServiceError("platform_application_service_unavailable", 502);

  const result = platformApplicationListSchema.safeParse(await response.json().catch(() => null));
  if (!result.success)
    throw rawCreateServiceError("platform_application_invalid_response", 502);
  return result.data;
}

async function platformTarget(id: string) {
  const resource = await rawRequireOAuthResourceById(id);
  const target = URL.parse(resource.identifier);
  if (!target || !isResourceServerOrigin(target, isDevelopment) ||
      target.origin !== resource.identifier)
    throw rawCreateServiceError("platform_application_not_supported", 404);
  if (resource.disabled)
    throw rawCreateServiceError("platform_application_resource_disabled", 422);

  return { target, resource };
}

async function registeredApplications(resource: Awaited<ReturnType<typeof rawRequireOAuthResourceById>>) {
  if (!resource.serviceKey || !resource.environment)
    throw rawCreateServiceError("platform_application_not_supported", 404);
  const directory = await rawGetApplicationDirectory(resource.environment);
  const service = directory.services[resource.serviceKey];
  if (!service || service.audience !== resource.identifier)
    throw rawCreateServiceError("platform_application_resource_mismatch", 409);
  return service;
}

export async function rawManagePlatformApplications(id: string, change?: Change) {
  const { target, resource } = await platformTarget(id);
  if (change && "id" in change && (change.enabled || change.machineEnabled)) {
    const { items } = await requestPlatformApplications(target);
    const row = items.find(({ id }) => id === change.id);
    if (!row) throw rawCreateServiceError("platform_application_conflict", 409);
    const { clientBindings, machineClientIds } = await registeredApplications(resource);
    const namespace = Object.hasOwn(clientBindings, row.clientId) ? clientBindings[row.clientId] : null;
    const machine = change.machineEnabled ?? row.machineEnabled;
    if (row.application !== namespace || (!namespace && !machine) ||
        (machine && !machineClientIds.includes(row.clientId)))
      throw rawCreateServiceError("platform_application_oauth_binding_required", 422);
  }
  return requestPlatformApplications(target, change);
}

export async function rawSyncPlatformApplications(id: string, clientId?: string) {
  const { target, resource } = await platformTarget(id);
  const { clientBindings, machineClientIds } = await registeredApplications(resource);
  const machines = new Set(machineClientIds);
  const clients = clientId ? [clientId] : [...new Set([
    ...Object.keys(clientBindings), ...machines,
    ...(await requestPlatformApplications(target)).items.map((row) => row.clientId),
  ])].sort();
  const input = platformBindingsSchema.parse({
    bindings: clients.map((clientId) => ({
      clientId,
      application: Object.hasOwn(clientBindings, clientId) ? clientBindings[clientId] : null,
      machineEnabled: machines.has(clientId),
    })),
  });
  return requestPlatformApplications(target, input);
}

// A remote outage must never undo an OAuth revocation. The admin can retry from the resource.
export async function rawSyncChangedBinding(resourceId: string, id: string) {
  try {
    const resource = await rawRequireOAuthResourceById(resourceId);
    if (!resource.serviceKey) return "skipped";
    const client = await rawRequireOAuthClientById(id);
    await rawSyncPlatformApplications(resourceId, client.clientId);
    return "synced";
  } catch {
    return "pending";
  }
}
