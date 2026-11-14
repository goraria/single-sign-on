import { validate } from "@gorth-io/structure/cores/uuid"
import z from "@gorth-io/structure/cores/zod"
import { createInsertSchema, createUpdateSchema } from "drizzle-orm/zod"
import { sql } from "drizzle-orm"

import {
  oauthClient,
  oauthResource,
  user,
  type OAuthClient,
} from "@/database/schema"
import {
  oauthGrantTypeSchema,
  oauthResponseTypeSchema,
  oauthScopeSchema,
  oauthTokenEndpointAuthMethodSchema,
  userRoleSchema,
} from "@/schemas/database"

export const adminUserSelection = {
  id: user.id,
  name: user.name,
  username: user.username,
  firstName: user.firstName,
  lastName: user.lastName,
  email: user.email,
  emailVerified: user.emailVerified,
  image: user.image,
  role: user.role,
  banned: user.banned,
  banExpires: user.banExpires,
  banReason: user.banReason,
  createdAt: user.createdAt,
  updatedAt: user.updatedAt,
}

export const adminSsoApplicationSelection = {
  id: oauthClient.id,
  clientId: oauthClient.clientId,
  name: oauthClient.name,
  metadata: oauthClient.metadata,
  referenceId: oauthClient.referenceId,
  uri: oauthClient.uri,
  icon: oauthClient.icon,
  redirectUris: oauthClient.redirectUris,
  postLogoutRedirectUris: oauthClient.postLogoutRedirectUris,
  backchannelLogoutUri: oauthClient.backchannelLogoutUri,
  clientCredentialsScopes: oauthClient.clientCredentialsScopes,
  scopes: oauthClient.scopes,
  grantTypes: oauthClient.grantTypes,
  responseTypes: oauthClient.responseTypes,
  public: oauthClient.public,
  requirePKCE: oauthClient.requirePKCE,
  tokenEndpointAuthMethod: oauthClient.tokenEndpointAuthMethod,
  skipConsent: oauthClient.skipConsent,
  disabled: oauthClient.disabled,
  createdAt: oauthClient.createdAt,
  updatedAt: oauthClient.updatedAt,
}

export const adminOAuthResourceSelection = {
  id: oauthResource.id,
  identifier: oauthResource.identifier,
  name: oauthResource.name,
  accessTokenTtl: oauthResource.accessTokenTtl,
  refreshTokenTtl: oauthResource.refreshTokenTtl,
  signingAlgorithm: oauthResource.signingAlgorithm,
  signingKeyId: oauthResource.signingKeyId,
  allowedScopes: oauthResource.allowedScopes,
  dpopBoundAccessTokensRequired: oauthResource.dpopBoundAccessTokensRequired,
  disabled: oauthResource.disabled,
  createdAt: oauthResource.createdAt,
  updatedAt: oauthResource.updatedAt,
  policyVersion: oauthResource.policyVersion,
  // Only expose a service identifier, never arbitrary private registry metadata.
  application: sql<string | null>`${oauthResource.metadata}->>'application'`,
}

function splitStringList(value: unknown) {
  if (Array.isArray(value)) {
    return value
  }

  if (typeof value === "string") {
    return value.split(/[\n,]/)
  }

  return value
}

const adminHttpUrlSchema = z
  .string()
  .url()
  .refine((value) => {
    const url = new URL(value)
    return (
      !url.username &&
      !url.password &&
      !value.includes("#") &&
      (url.protocol === "https:" ||
        (url.protocol === "http:" &&
          ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname)))
    )
  }, "Use HTTPS or a loopback development URL without credentials or fragments")

export const adminUrlListSchema = z.preprocess(
  splitStringList,
  z
    .array(z.string().trim())
    .transform((values) => values.filter(Boolean))
    .pipe(z.array(adminHttpUrlSchema).min(1))
    .transform((values) =>
      Array.from(new Set(values.map((value) => new URL(value).toString())))
    )
)

export const adminOptionalUrlListSchema = z.preprocess(
  splitStringList,
  z
    .array(z.string().trim())
    .transform((values) => values.filter(Boolean))
    .pipe(z.array(adminHttpUrlSchema))
    .transform((values) =>
      Array.from(new Set(values.map((value) => new URL(value).toString())))
    )
)

export const adminScopeListSchema = z.preprocess(
  splitStringList,
  z
    .array(z.string().trim())
    .transform((values) => values.filter(Boolean))
    .pipe(z.array(oauthScopeSchema))
)

export const adminGrantTypeListSchema = z.preprocess(
  splitStringList,
  z
    .array(z.string().trim())
    .transform((values) => values.filter(Boolean))
    .pipe(z.array(oauthGrantTypeSchema))
)

export const adminResponseTypeListSchema = z.preprocess(
  splitStringList,
  z
    .array(z.string().trim())
    .transform((values) => values.filter(Boolean))
    .pipe(z.array(oauthResponseTypeSchema))
)

export const adminOptionalStringSchema = z.preprocess(
  (value) => (typeof value === "string" && value.trim() ? value.trim() : null),
  z.string().nullable()
)

export const adminOptionalUrlSchema = z.preprocess(
  (value) => (typeof value === "string" && value.trim() ? value.trim() : null),
  adminHttpUrlSchema.nullable()
)

const adminSsoApplicationSchema = z.object({
  commerceApplication: z.enum(["marketplace", "restaurant"]).nullable().optional(),
  clientId: z
    .string()
    .trim()
    .min(3)
    .max(128)
    .regex(/^[a-zA-Z0-9][a-zA-Z0-9._:-]{2,127}$/),
  name: z.string().trim().min(1),
  environment: z.enum(["local", "production"]).optional(),
  description: adminOptionalStringSchema.optional(),
  homepageUrl: adminOptionalUrlSchema.optional(),
  icon: adminOptionalStringSchema.optional(),
  redirectUris: adminUrlListSchema,
  postLogoutRedirectUris: adminOptionalUrlListSchema.optional(),
  backchannelLogoutUri: adminOptionalUrlSchema.optional(),
  clientCredentialsScopes: adminScopeListSchema.optional(),
  scopes: adminScopeListSchema,
  grantTypes: adminGrantTypeListSchema,
  responseTypes: adminResponseTypeListSchema,
  public: z.boolean(),
  requirePKCE: z.boolean(),
  tokenEndpointAuthMethod: oauthTokenEndpointAuthMethodSchema,
  skipConsent: z.boolean(),
  disabled: z.boolean(),
})

export const adminSsoApplicationPayloadSchema = adminSsoApplicationSchema
  .omit({ clientId: true })
  .extend({
    clientId: adminSsoApplicationSchema.shape.clientId.optional(),
    scopes: adminScopeListSchema.default([
      "openid",
      "profile",
      "email",
      "offline_access",
    ]),
    grantTypes: adminGrantTypeListSchema.default([
      "authorization_code",
      "refresh_token",
    ]),
    responseTypes: adminResponseTypeListSchema.default(["code"]),
    public: z.boolean().default(false),
    requirePKCE: z.boolean().default(true),
    tokenEndpointAuthMethod: oauthTokenEndpointAuthMethodSchema.default("client_secret_basic"),
    skipConsent: z.boolean().default(true),
    disabled: z.boolean().default(false),
  })

export const adminSsoApplicationPatchSchema =
  adminSsoApplicationSchema.partial()

export const adminSsoApplicationListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  search: z.string().trim().max(128).default(""),
  status: z.enum(["enabled", "disabled"]).optional(),
  sortBy: z
    .enum(["name", "clientId", "homepageUrl", "state", "updatedAt"])
    .default("updatedAt"),
  sortOrder: z.enum(["asc", "desc"]).default("desc"),
})

export const adminUserRoleSchema = userRoleSchema

const adminUserInsertSchema = createInsertSchema(user, {
  name: z.string().trim().min(1).max(255),
  username: z
    .string()
    .trim()
    .min(5)
    .max(32)
    .regex(/^[a-z0-9._]+$/),
  email: z
    .string()
    .trim()
    .max(255)
    .email()
    .transform((value) => value.toLowerCase()),
  firstName: z.string().trim().min(1).max(128),
  lastName: z.string().trim().min(1).max(128),
  image: adminOptionalStringSchema.optional(),
  banExpires: z.coerce.date().nullable().optional(),
  banReason: adminOptionalStringSchema.optional(),
})

const adminUserUpdateSchema = createUpdateSchema(user, {
  name: z.string().trim().min(1).max(255),
  username: z
    .string()
    .trim()
    .min(5)
    .max(32)
    .regex(/^[a-z0-9._]+$/),
  email: z
    .string()
    .trim()
    .max(255)
    .email()
    .transform((value) => value.toLowerCase()),
  firstName: z.string().trim().min(1).max(128),
  lastName: z.string().trim().min(1).max(128),
  image: adminOptionalStringSchema.optional(),
  banExpires: z.coerce.date().nullable().optional(),
  banReason: adminOptionalStringSchema.optional(),
})

export const adminUserPayloadSchema = adminUserInsertSchema
  .pick({
    firstName: true,
    lastName: true,
    username: true,
    name: true,
    email: true,
    image: true,
    role: true,
    banned: true,
    emailVerified: true,
    banExpires: true,
    banReason: true,
  })
  .extend({ password: z.string().min(8).max(128) })

export const adminUserPatchSchema = adminUserUpdateSchema
  .pick({
    firstName: true,
    lastName: true,
    username: true,
    name: true,
    email: true,
    image: true,
    role: true,
    banned: true,
    emailVerified: true,
    banExpires: true,
    banReason: true,
  })
  .extend({ password: z.string().min(8).max(128).optional() })

export const adminUserListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  search: z.string().trim().max(128).default(""),
  state: z.enum(["verified", "unverified", "banned"]).optional(),
  role: adminUserRoleSchema.optional(),
  sortBy: z
    .enum(["name", "email", "role", "state", "createdAt", "updatedAt"])
    .default("name"),
  sortOrder: z.enum(["asc", "desc"]).default("asc"),
})

export const adminOAuthResourceListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  search: z.string().trim().max(256).default(""),
  status: z.enum(["enabled", "disabled"]).optional(),
  sortBy: z
    .enum(["name", "identifier", "accessTokenTtl", "state", "updatedAt"])
    .default("updatedAt"),
  sortOrder: z.enum(["asc", "desc"]).default("desc"),
})

export const adminOAuthResourcePayloadSchema = z.object({
  application: z.string().trim().min(1).max(64).regex(/^[a-z][a-z0-9-]*$/).nullable().optional(),
  identifier: z
    .string()
    .trim()
    .max(2048)
    .url()
    .refine((value) => {
      try {
        const url = new URL(value)
        return (
          !value.includes("#") &&
          !url.username &&
          !url.password &&
          (url.protocol === "https:" ||
            (url.protocol === "http:" &&
              ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname)))
        )
      } catch {
        return false
      }
    }, "Use HTTPS or a localhost development URL without credentials or fragments"),
  name: z.string().trim().min(1).max(255),
  accessTokenTtl: z.number().int().positive().max(2147483647).nullable(),
  refreshTokenTtl: z.number().int().positive().max(2147483647).nullable(),
  signingAlgorithm: z
    .enum(["RS256", "PS256", "ES256", "ES512", "EdDSA"])
    .nullable(),
  signingKeyId: z.string().trim().min(1).max(255).nullable(),
  allowedScopes: z.array(oauthScopeSchema).max(256).nullable(),
  dpopBoundAccessTokensRequired: z.boolean(),
  disabled: z.boolean(),
})

export type AdminOAuthResourcePayload = z.infer<
  typeof adminOAuthResourcePayloadSchema
>

export const adminIdParamsSchema = z.object({
  id: z.string().refine(validate, "Invalid UUID"),
})

export type AdminSsoApplicationPayload = z.infer<
  typeof adminSsoApplicationPayloadSchema
>
export type AdminSsoApplicationPatch = z.infer<
  typeof adminSsoApplicationPatchSchema
>
export type AdminSsoApplicationListQuery = z.infer<
  typeof adminSsoApplicationListQuerySchema
>
export type AdminUserPayload = z.infer<typeof adminUserPayloadSchema>
export type AdminUserPatch = z.infer<typeof adminUserPatchSchema>
export type AdminUserListQuery = z.infer<typeof adminUserListQuerySchema>
export type AdminOAuthResourceListQuery = z.infer<
  typeof adminOAuthResourceListQuerySchema
>
export type AdminSsoApplicationRecord = Pick<
  OAuthClient,
  keyof typeof adminSsoApplicationSelection
>
