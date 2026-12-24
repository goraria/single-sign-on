import type { Context } from "hono";
import { assertMutationOrigin } from "@gorth-com/structure/modules/auth/server";
import { rawCreateServiceError } from "@/models";
import { adminIdParamsSchema } from "@/schemas/admin";
import { platformApplicationChangeSchema, platformApplicationSyncSchema } from "@/schemas/platform-application";
import { rawManagePlatformApplications, rawSyncPlatformApplications } from "@/services/platform-application";
import { appUrl } from "@/utils/environment";

export async function actListPlatformApplications(context: Context) {
  const { id } = adminIdParamsSchema.parse(context.req.param());
  return context.json(await rawManagePlatformApplications(id));
}

export async function actUpdatePlatformApplications(context: Context) {
  try {
    assertMutationOrigin(context.req.raw.headers, [new URL(appUrl ?? "").origin]);
  } catch {
    throw rawCreateServiceError("invalid_origin", 403);
  }
  const { id } = adminIdParamsSchema.parse(context.req.param());
  if (context.req.header("content-type")?.split(";")[0]?.trim() !== "application/json")
    throw rawCreateServiceError("invalid_content_type", 415);
  const input = await context.req.json().catch(() => null);
  if (context.req.method === "POST") {
    platformApplicationSyncSchema.parse(input);
    return context.json(await rawSyncPlatformApplications(id));
  }
  const change = platformApplicationChangeSchema.parse(input);
  return context.json(await rawManagePlatformApplications(id, change));
}
