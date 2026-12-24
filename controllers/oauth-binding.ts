import { rawSyncChangedBinding } from "@/services/platform-application"
import type { Context } from "hono"
import { adminIdParamsSchema } from "@/schemas/admin"
import { oauthBindingParamsSchema } from "@/schemas/oauth-binding"
import {
  rawListOAuthBindingsManagement,
  rawLinkOAuthBindingManagement,
  rawUnlinkOAuthBindingManagement,
} from "@/models/oauth-binding"

export async function actListOAuthBindings(context: Context) {
  const { id } = adminIdParamsSchema.parse(context.req.param())
  return context.json({ data: await rawListOAuthBindingsManagement(id) })
}
export async function actLinkOAuthBinding(context: Context) {
  const { id, resourceId } = oauthBindingParamsSchema.parse(
    context.req.param()
  )
  return context.json({
    data: {
      ...await rawLinkOAuthBindingManagement(id, resourceId, context.req.raw.headers),
      platformSync: await rawSyncChangedBinding(resourceId, id),
    },
  })
}
export async function actUnlinkOAuthBinding(context: Context) {
  const { id, resourceId } = oauthBindingParamsSchema.parse(
    context.req.param()
  )
  return context.json({
    data: {
      ...await rawUnlinkOAuthBindingManagement(id, resourceId, context.req.raw.headers),
      platformSync: await rawSyncChangedBinding(resourceId, id),
    },
  })
}
