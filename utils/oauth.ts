export const oauthManagementReference = "sso-administration"

// Existing SSO-to-Media registration. Changing this binding requires a registry migration.
export const ssoMediaClientId = "gorth-single-sign-on"

export const oidcScopes = [
  "openid",
  "profile",
  "email",
  "offline_access",
] as const

export function getOAuthMetadata(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {}
}
