
import { adminServices } from "@/utils/constant";
import type { Credential, OAuthResource } from "@/utils/interface"

// ======
// OAuth Constants and Metadata
// ======
export const oauthManagementReference = "sso-administration";
export const redirectPolicyScope = "sso:redirect-policy:read";
export const commerceApplications = ["marketplace", "restaurant", "hospitality"] as const;
export const oauthDirectoryKeyPattern = /^[a-z][a-z0-9-]{0,63}$/;
export const mediaDelegationScopes = ["openid", "profile", "email", "sso:read", "sso:write"] as const;
export const oidcScopes = [
  "openid",
  "profile",
  "email",
  "offline_access",
] as const;
export function getOAuthMetadata(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

// ======
// Oauth Client
// ======
export function isExternalRedirect(value: string | null) {
  if (!value) {
    return false;
  }

  try {
    const target = new URL(value);
    return ["http:", "https:"].includes(target.protocol);
  } catch {
    return false;
  }
}
export function buildLegacyDisabledPath() {
  return "/auth/error?error=legacy_sso_issue_disabled";
}
export function hasOAuthQuery(searchParams: URLSearchParams) {
  return Boolean(
    searchParams.get("client_id") &&
    searchParams.get("redirect_uri") &&
    searchParams.get("response_type"),
  );
}
export function buildOAuthAuthorizePath(searchParams: URLSearchParams) {
  return `/auth/oauth2/authorize?${searchParams.toString()}`;
}
// ======
// Oauth Resource
// ======
export const oauthSigningAlgorithms = [
  "RS256",
  "PS256",
  "ES256",
  "ES512",
  "EdDSA",
] as const;
export function getOAuthResourceService(
  resource: Pick<OAuthResource, "application">,
) {
  return adminServices.find(
    (service) => resource.application === `shared-${service.repository}`,
  );
}

// ======
// Oauth Scope
// ======
export function getOAuthScopeGroups(scope: string) {
  return scope.split(":").slice(0, -1);
}
export function countVisibleScopes(
  available: number,
  widths: readonly number[],
  overflowWidths: readonly number[],
  gap: number,
) {
  let used = 0;
  let visible = 0;
  for (let count = 0; count <= widths.length; count++) {
    if (count > 0) used += widths[count - 1] + (count > 1 ? gap : 0);
    const hidden = widths.length - count;
    const required =
      used + (hidden ? overflowWidths[hidden - 1] + (count ? gap : 0) : 0);
    if (required <= available) visible = count;
  }
  return visible;
}

// ======
// Oauth Credential Handoff
// ======

const credentials = new Map<string, { value: Credential; expires: number }>();
export function handoffOAuthCredential(value: Credential) {
  credentials.set(value.id, { value, expires: Date.now() + 60000 });
  setTimeout(() => credentials.delete(value.id), 60000);
}
export function readOAuthCredential(id: string) {
  const entry = credentials.get(id);
  return entry && entry.expires > Date.now() ? entry.value : null;
}
export function forgetOAuthCredential(id: string) {
  credentials.delete(id);
}
