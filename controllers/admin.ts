import type { Context } from "hono"
import type { ContentfulStatusCode } from "hono/utils/http-status"
import { isAPIError } from "better-auth/api"
import { rawRotateSsoApplicationCredentialManagement } from "@/models/oauth-client"

import {
  adminIdParamsSchema,
  adminOAuthResourceListQuerySchema,
  adminSsoApplicationListQuerySchema,
  adminSsoApplicationPatchSchema,
  adminSsoApplicationPayloadSchema,
  adminUserListQuerySchema,
  adminUserPatchSchema,
  adminUserPayloadSchema,
} from "@/schemas/admin"
import { adminOAuthResourcePayloadSchema } from "@/schemas/oauth-resource"
import {
  rawCreateSsoApplicationManagement,
  rawDeleteSsoApplicationManagement,
  rawGetSsoApplicationManagement,
  rawListSsoApplicationsManagement,
  rawUpdateSsoApplicationManagement,
} from "@/models/oauth-client"
import {
  rawCreateUserManagement,
  rawGetUserByIdManagement,
  rawListUsersManagement,
  rawUpdateUserManagement,
} from "@/models/user"
import {
  rawListOAuthResourcesManagement,
  rawGetOAuthResourceManagement,
  rawCreateOAuthResourceManagement,
  rawUpdateOAuthResourceManagement,
  rawDeleteOAuthResourceManagement,
} from "@/models/oauth-resource"
import {
  adminAuditQuerySchema,
  adminConsentQuerySchema,
  adminSessionQuerySchema,
} from "@/schemas/admin-security"
import { rawListAuditLogsManagement } from "@/models/audit-log"
import { rawListSessionsManagement, rawRevokeSessionManagement, rawRevokeUserSessionsManagement } from "@/models/session"
import { rawListOAuthConsentsManagement, rawRevokeOAuthConsentManagement } from "@/models/oauth-consent"
import { isDevelopment } from "@/utils/environment"

export async function actListSsoApplications(context: Context) {
  const options = adminSsoApplicationListQuerySchema.parse(context.req.query())
  return context.json({ data: await rawListSsoApplicationsManagement(options) })
}

export async function actGetSsoApplication(context: Context) {
  const { id } = adminIdParamsSchema.parse(context.req.param())
  return context.json({ data: await rawGetSsoApplicationManagement(id) })
}

export async function actCreateSsoApplication(context: Context) {
  const input = adminSsoApplicationPayloadSchema.parse(await context.req.json())
  try {
    const data = await rawCreateSsoApplicationManagement(input, context.req.raw.headers)
    return context.json({ data, message: "SSO application created" })
  } catch (error) {
    return oauthClientErrorResponse(context, error, "oauth_client_registration_rejected")
  }
}

function oauthClientErrorResponse(context: Context, error: unknown, fallback: string) {
  if (!isAPIError(error) || error.statusCode < 400 || error.statusCode >= 500)
    throw error

  const code = error.body?.error ?? error.body?.code
  const description = error.body?.error_description
  const backchannelRejected =
    code === "invalid_client_metadata" &&
    description === "backchannel_logout_requires_public_https"
  return context.json(
    {
      error: backchannelRejected
        ? description
        : typeof code === "string" && /^[a-z0-9_]+$/i.test(code)
          ? code
          : fallback,
      ...(isDevelopment &&
      error.statusCode === 400 &&
      (code === "invalid_client_metadata" || code === "invalid_scope") &&
      typeof description === "string"
        ? { error_description: description }
        : {}),
    },
    error.statusCode as ContentfulStatusCode
  )
}

export async function actUpdateSsoApplication(context: Context) {
  const { id } = adminIdParamsSchema.parse(context.req.param())
  const input = adminSsoApplicationPatchSchema.parse(await context.req.json())
  try {
    const data = await rawUpdateSsoApplicationManagement(
      id,
      input,
      context.req.raw.headers
    )
    return context.json({ data, message: "SSO application updated" })
  } catch (error) {
    return oauthClientErrorResponse(context, error, "oauth_client_update_rejected")
  }
}

export async function actDeleteSsoApplication(context: Context) {
  const { id } = adminIdParamsSchema.parse(context.req.param())
  return context.json({
    data: await rawDeleteSsoApplicationManagement(id, context.req.raw.headers),
    message: "SSO application deleted",
  })
}
export async function actRotateSsoApplicationCredential(context: Context) {
  const { id } = adminIdParamsSchema.parse(context.req.param())
  context.header("Cache-Control", "no-store, private")
  return context.json(
    {
      data: await rawRotateSsoApplicationCredentialManagement(
        id,
        context.req.raw.headers
      ),
    },
    200
  )
}

export async function actListUsers(context: Context) {
  const options = adminUserListQuerySchema.parse(context.req.query())
  return context.json({ data: await rawListUsersManagement(options) })
}

export async function actGetUserById(context: Context) {
  const { id } = adminIdParamsSchema.parse(context.req.param())
  return context.json({ data: await rawGetUserByIdManagement(id) })
}

export async function actCreateUser(context: Context) {
  const input = adminUserPayloadSchema.parse(await context.req.json())
  return context.json({
    data: await rawCreateUserManagement(input, context.req.header()),
    message: "User created",
  })
}

export async function actUpdateUser(context: Context) {
  const { id } = adminIdParamsSchema.parse(context.req.param())
  const input = adminUserPatchSchema.parse(await context.req.json())
  return context.json({
    data: await rawUpdateUserManagement(id, input, context.req.header()),
    message: "User updated",
  })
}

export async function actListSessions(context: Context) {
  const options = adminSessionQuerySchema.parse(context.req.query())
  return context.json({ data: await rawListSessionsManagement(options) })
}

export async function actListOAuthResources(context: Context) {
  const options = adminOAuthResourceListQuerySchema.parse(context.req.query())
  return context.json({ data: await rawListOAuthResourcesManagement(options) })
}

export async function actGetOAuthResource(context: Context) {
  const { id } = adminIdParamsSchema.parse(context.req.param())
  return context.json({ data: await rawGetOAuthResourceManagement(id) })
}

export async function actCreateOAuthResource(context: Context) {
  const input = adminOAuthResourcePayloadSchema.parse(await context.req.json())
  return context.json(
    {
      data: await rawCreateOAuthResourceManagement(input, context.req.raw.headers),
      message: "OAuth resource created",
    },
    201
  )
}

export async function actUpdateOAuthResource(context: Context) {
  const { id } = adminIdParamsSchema.parse(context.req.param())
  const input = adminOAuthResourcePayloadSchema.parse(await context.req.json())
  return context.json({
    data: await rawUpdateOAuthResourceManagement(id, input, context.req.raw.headers),
    message: "OAuth resource updated",
  })
}

export async function actDeleteOAuthResource(context: Context) {
  const { id } = adminIdParamsSchema.parse(context.req.param())
  return context.json({
    data: await rawDeleteOAuthResourceManagement(id, context.req.raw.headers),
    message: "OAuth resource deleted",
  })
}

export async function actListOAuthConsents(context: Context) {
  const options = adminConsentQuerySchema.parse(context.req.query())
  return context.json({ data: await rawListOAuthConsentsManagement(options) })
}

export async function actListAuditLogs(context: Context) {
  const options = adminAuditQuerySchema.parse(context.req.query())
  return context.json({ data: await rawListAuditLogsManagement(options) })
}

export async function actRevokeAdminSession(context: Context) {
  const { id } = adminIdParamsSchema.parse(context.req.param())
  return context.json({
    data: await rawRevokeSessionManagement(id, context.req.raw.headers),
  })
}

export async function actRevokeAdminUserSessions(context: Context) {
  const { id } = adminIdParamsSchema.parse(context.req.param())
  return context.json({
    data: await rawRevokeUserSessionsManagement(id, context.req.raw.headers),
  })
}

export async function actRevokeOAuthConsent(context: Context) {
  const { id } = adminIdParamsSchema.parse(context.req.param())
  return context.json({ data: await rawRevokeOAuthConsentManagement(id) })
}
