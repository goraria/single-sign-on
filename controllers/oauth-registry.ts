import { adminIdParamsSchema } from "@/schemas/admin"
import { rawAdoptOAuthClientManagement } from "@/models/oauth-client"
import type { Context } from "hono"
import { oauthScopePublicationSchema } from "@/schemas/oauth-registry"
import {
  rawListOAuthScopeRevisionsManagement,
  rawPublishOAuthScopeRevisionManagement,
} from "@/models/oauth-scope-revision"

export async function actListOAuthScopeRevisions(context: Context) {
  return context.json({ data: await rawListOAuthScopeRevisionsManagement() })
}

export async function actPublishOAuthScopeRevision(context: Context) {
  const actor = context.get("adminActor") as { id: string }
  const input = oauthScopePublicationSchema.parse(await context.req.json())
  return context.json(
    { data: await rawPublishOAuthScopeRevisionManagement(input, actor.id) },
    201
  )
}

export async function actAdoptOAuthClient(context: Context) {
  const { id } = adminIdParamsSchema.parse(context.req.param())
  return context.json({ data: await rawAdoptOAuthClientManagement(id) })
}
