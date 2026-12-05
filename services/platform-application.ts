import "server-only";

import { encodeBasicCredentials } from "better-auth/oauth2";
import { isAPIError } from "better-auth/api";
import { createFetcher } from "@gorth-com/structure/modules/http";
import { isResourceServerOrigin } from "@gorth-com/principle/modules/http/resource-origin";
import type z from "@gorth-com/structure/cores/zod";
import { authServer } from "@/lib/auth/server";
import { rawRequireOAuthResourceById } from "@/models/oauth-resource";
import { rawGetOAuthBindingClientManagement } from "@/models/oauth-binding";
import { rawCreateServiceError } from "@/models";
import { platformApplicationListSchema, type platformApplicationChangeSchema } from "@/schemas/platform-application";
import { fetchPlatformService, platformServiceResponseLimit } from "@/modules/principle/platform-service-transport";
import { betterAuthUrl, isDevelopment, oauthClientId, oauthClientSecret } from "@/utils/environment";

const fetcher = createFetcher({
  cache: "no-store",
  credentials: "omit",
  redirect: "error",
  timeout: 5_000,
  maxResponseBytes: platformServiceResponseLimit,
});

type Change = z.infer<typeof platformApplicationChangeSchema>;

async function requestPlatformApplications(
  target: URL,
  change?: Change,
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

  const response = await fetcher({
    url: new URL("/internal/platform-application", target),
    method: change ? "PATCH" : "GET",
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

export async function rawManagePlatformApplications(id: string, change?: Change) {
  const resource = await rawRequireOAuthResourceById(id);
  const target = URL.parse(resource.identifier);
  if (!target || !isResourceServerOrigin(target, isDevelopment) ||
      target.origin !== resource.identifier)
    throw rawCreateServiceError("platform_application_not_supported", 404);
  if (resource.disabled)
    throw rawCreateServiceError("platform_application_resource_disabled", 422);

  if (change && "id" in change && (change.enabled || change.machineEnabled)) {
    const { items } = await requestPlatformApplications(target);
    const row = items.find(({ id }) => id === change.id);
    if (!row) throw rawCreateServiceError("platform_application_conflict", 409);
    const client = await rawGetOAuthBindingClientManagement(row.clientId, resource.identifier);
    if (!client || (change.machineEnabled &&
      (!client.grantTypes?.includes("client_credentials") || !client.machineScopes?.length)))
      throw rawCreateServiceError("platform_application_oauth_binding_required", 422);
  }
  return requestPlatformApplications(target, change);
}
