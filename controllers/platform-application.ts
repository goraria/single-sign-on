import type { Context } from "hono";
import { assertMutationOrigin } from "@gorth-com/structure/modules/auth/server";
import { rawCreateServiceError } from "@/models";
import { adminIdParamsSchema } from "@/schemas/admin";
import { platformApplicationChangeSchema } from "@/schemas/platform-application";
import { rawManagePlatformApplications } from "@/services/platform-application";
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
  if (context.req.header("content-type")?.split(";")[0].trim() !== "application/json")
    throw rawCreateServiceError("invalid_content_type", 415);
  const change = platformApplicationChangeSchema.parse(await context.req.json().catch(() => null));
  return context.json(await rawManagePlatformApplications(id, change));
}
