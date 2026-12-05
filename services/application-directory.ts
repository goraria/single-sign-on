import "server-only"
import { rawListEnabledOAuthBindings } from "@/models/oauth-binding"
import { rawListEnabledOAuthDirectoryClients } from "@/models/oauth-client"
import { rawListEnabledOAuthDirectoryResources } from "@/models/oauth-resource"
import { betterAuthUrl, oauthClientId } from "@/utils/environment"
import {
  buildApplicationDirectory,
  type DirectoryEnvironment,
} from "@/modules/structure/application-directory"
import { HTTPException } from "hono/http-exception"

// Public projection of administrator-managed OAuth registrations. Never returns credentials,
// user records, redirect lists, arbitrary metadata, scope grants or private storage profiles.
export async function rawGetApplicationDirectory(
  environment: DirectoryEnvironment
) {
  if (!betterAuthUrl)
    throw new HTTPException(503, { message: "directory_not_configured" })
  const [clients, resources, bindings] = await Promise.all([
    rawListEnabledOAuthDirectoryClients(),
    rawListEnabledOAuthDirectoryResources(),
    rawListEnabledOAuthBindings(),
  ])
  return buildApplicationDirectory(
    clients,
    resources,
    environment,
    betterAuthUrl,
    bindings,
    oauthClientId,
  )
}
