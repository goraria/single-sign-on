

import { type AdminSsoApplicationRecord } from "@/schemas/admin";
import { oauthClientMetadataSchema } from "@/schemas/sso";
import { oauthManagementReference, oidcScopes, oauthSigningAlgorithms } from "@/utils/oauth";
import type {
  AccountProfileDefaults,
  AuthUser,
  CurrencyOptions,
  OAuthResource,
  OAuthResourceFormState,
  OAuthResourcePayload,
  ProfileNameValues,
  SsoApplication,
  SsoApplicationFormState,
  SsoApplicationPayload,
} from "@/utils/interface"

// ======
// Text, Date and Account
// ======
export const displayNameFormats = [
  "first-last",
  "last-first",
  "first",
  "last",
  "username",
] as const;
export const userRoles = ["user", "admin", "vice", "master"] as const;
export type DisplayNameFormat = (typeof displayNameFormats)[number];
export type UserRole = (typeof userRoles)[number];
export function isAdminRole(role: unknown) {
  return role === "admin" || role === "master";
}

export function sanitizeUsernameInput(value: string) {
  return value.replace(/[^a-z0-9._]/g, "");
}
export function capitalizeFirstLetter(value: string) {
  return value ? value[0].toUpperCase() + value.slice(1) : value;
}
export function formatUsernameLabel(value: string, fallback = "") {
  return capitalizeFirstLetter(value.trim().toLowerCase()) || fallback;
}
export function formatDate(value: Date | string | number) {
  return new Intl.DateTimeFormat("en-US", {
    month: "2-digit",
    day: "2-digit",
    year: "numeric",
  }).format(new Date(value));
}
export function formatDateTime(
  value: Date | string | number,
  locales = "en-US",
) {
  return new Date(value).toLocaleString(locales);
}
export function formatCountdown(seconds: number) {
  const safeSeconds = Math.max(0, Math.floor(seconds));
  const minutes = Math.floor(safeSeconds / 60);
  const remainingSeconds = safeSeconds % 60;

  return `${String(minutes).padStart(2, "0")}:${String(remainingSeconds).padStart(2, "0")}`;
}
export function matchesSearchQuery(value: string, query: string) {
  return value.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase());
}
export function compareText(
  left: string,
  right: string,
  direction: "asc" | "desc" = "asc",
) {
  const result = left.localeCompare(right);
  return direction === "asc" ? result : -result;
}
export function getPageNumbers(currentPage: number, pageCount: number) {
  if (pageCount <= 3) {
    return Array.from({ length: pageCount }, (_, index) => index + 1);
  }
  if (currentPage <= 2) return [1, 2, 3];
  if (currentPage >= pageCount - 1)
    return [pageCount - 2, pageCount - 1, pageCount];
  return [currentPage - 1, currentPage, currentPage + 1];
}
export function parseSpaceSeparatedValues(value: string) {
  return value
    .split(/\s+/)
    .map((item) => item.trim())
    .filter(Boolean);
}
export function resolveInternalPath(value: unknown, fallback = "/") {
  return typeof value === "string" &&
    value.startsWith("/") &&
    !value.startsWith("//")
    ? value
    : fallback;
}
export function getFormErrorMessage(error: unknown): string | null {
  if (typeof error === "string") return error;
  if (!error || typeof error !== "object") return null;

  if ("message" in error && typeof error.message === "string") {
    return error.message;
  }

  if ("issues" in error && Array.isArray(error.issues)) {
    return error.issues.map(getFormErrorMessage).find(Boolean) ?? null;
  }

  return (
    Object.values(error)
      .flatMap((value) => (Array.isArray(value) ? value : [value]))
      .map(getFormErrorMessage)
      .find(Boolean) ?? null
  );
}
export function getErrorCode(error: unknown): string | null {
  if (!error || typeof error !== "object") return null;

  return "code" in error && typeof error.code === "string" ? error.code : null;
}
export function formatDisplayName(
  format: DisplayNameFormat,
  values: ProfileNameValues,
) {
  const firstName = values.firstName.trim();
  const lastName = values.lastName.trim();
  const username = values.username;

  switch (format) {
    case "last-first":
      return `${lastName} ${firstName}`.trim();
    case "first":
      return firstName;
    case "last":
      return lastName;
    case "username":
      return formatUsernameLabel(username);
    default:
      return `${firstName} ${lastName}`.trim();
  }
}
export function resolveDisplayNameFormat(
  name: string | undefined,
  values: ProfileNameValues,
): DisplayNameFormat {
  return (
    displayNameFormats.find(
      (format) => formatDisplayName(format, values) === name,
    ) ?? "first-last"
  );
}
export function getAccountProfileDefaults(
  account: AuthUser | null,
): AccountProfileDefaults {
  const values = {
    username: account?.username ?? "",
    firstName: account?.firstName ?? "",
    lastName: account?.lastName ?? "",
  };

  return {
    ...values,
    nameFormat:
      values.firstName && values.lastName
        ? resolveDisplayNameFormat(account?.name, values)
        : "username",
    email: account?.email ?? "",
    image: account?.image ?? "",
  };
}
export function getForwardedOrigin(request: Request, fallback: string) {
  const host = request.headers.get("x-forwarded-host");
  if (!host) return new URL(fallback).origin;

  const protocol = request.headers.get("x-forwarded-proto") ?? "https";
  return (
    parseHttpUrl(`${protocol}://${host}`)?.origin ?? new URL(fallback).origin
  );
}
export function isRouteMatch(pathname: string, route: string) {
  return pathname === route || pathname.startsWith(`${route}/`);
}
export function isPublicRoute(
  pathname: string,
  publicPrefixes: readonly string[],
) {
  return (
    pathname === "/" ||
    publicPrefixes.some((prefix) => isRouteMatch(pathname, prefix))
  );
}
export function hasSearchParameters(
  searchParams: URLSearchParams,
  parameters: readonly string[],
) {
  return parameters.every((parameter) => searchParams.has(parameter));
}
export function copyUrlSearch(source: URL, target: URL) {
  target.search = source.search;
  return target;
}
export function getSetCookieValues(response: Response) {
  const headers = response.headers as Headers & {
    getSetCookie?: () => string[];
  };
  const cookies = headers.getSetCookie?.() ?? [];
  const fallback = response.headers.get("set-cookie");

  return cookies.length > 0 ? cookies : fallback ? [fallback] : [];
}
export function normalizeClientCookie(cookie: string) {
  let value = cookie
    .replace(/;\s*Domain=[^;]*/gi, "")
    .replace(/;\s*Partitioned/gi, "");

  if (!/;\s*Path=/i.test(value)) value += "; Path=/";
  return value;
}
export function appendResponseCookies(
  target: Headers,
  source: Response,
  normalize = false,
) {
  const cookies = getSetCookieValues(source);

  for (const cookie of cookies) {
    target.append(
      "set-cookie",
      normalize ? normalizeClientCookie(cookie) : cookie,
    );
  }

  return cookies.length;
}
export function withResponseCookies<T extends Response>(
  target: T,
  source: Response,
  normalize = false,
) {
  appendResponseCookies(target.headers, source, normalize);
  return target;
}
export function getNoStoreHeaders(headers: HeadersInit = {}) {
  return new Headers({
    "Cache-Control": "no-store",
    "Referrer-Policy": "no-referrer",
    ...Object.fromEntries(new Headers(headers)),
  });
}

// ======
// URL
// ======
export function isLoopbackUrl(url: URL) {
  return (
    url.hostname === "localhost" ||
    url.hostname === "[::1]" ||
    /^127\.\d+\.\d+\.\d+$/.test(url.hostname)
  );
}
export function isSafeOAuthHttpUrl(url: URL) {
  return (
    !url.username &&
    !url.password &&
    !url.href.includes("#") &&
    !url.href.includes("*") &&
    (url.protocol === "https:" ||
      (url.protocol === "http:" && isLoopbackUrl(url)))
  );
}
export function allowLocalAppRedirect(url: URL) {
  return url.protocol === "http:" && isSafeOAuthHttpUrl(url);
}
export function parseHttpUrl(
  value: string | null | undefined,
  base?: string | URL,
) {
  if (!value) return null;

  try {
    const target = base ? new URL(value, base) : new URL(value);
    return ["http:", "https:"].includes(target.protocol) ? target : null;
  } catch {
    return null;
  }
}
export function requireUrl(value: string | null | undefined, name: string) {
  const target = parseHttpUrl(value);
  if (!target) throw new Error(`Missing or invalid ${name}`);
  return target;
}
export function resolveOrigin(
  value: string | null | undefined,
  fallback: string,
) {
  return parseHttpUrl(value)?.origin ?? new URL(fallback).origin;
}
export function normalizeOrigin(value: string | undefined | null) {
  if (!value) {
    return null;
  }

  try {
    const url = new URL(value);
    return ["http:", "https:"].includes(url.protocol) &&
      !url.username &&
      !url.password
      ? url.origin
      : null;
  } catch {
    return null;
  }
}
export function normalizeUrl(value: string) {
  try {
    const url = new URL(value);
    url.hash = "";
    return url.toString();
  } catch {
    return null;
  }
}

// ======
// Currency
// ======

export function formatCurrency(amount: number, options: CurrencyOptions = {}) {
  const {
    currency = "USD",
    locale = "en-US",
    minimumFractionDigits,
    maximumFractionDigits,
    noDecimals,
  } = options;
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    minimumFractionDigits: noDecimals ? 0 : minimumFractionDigits,
    maximumFractionDigits: noDecimals ? 0 : maximumFractionDigits,
  }).format(amount);
}

// ======
// Dashboard
// ======
export type DashboardRole = Exclude<UserRole, "master">;
export function getDashboardPath(role: unknown) {
  switch (role) {
    case "user":
      return "/user";
    case "vice":
      return "/vice";
    case "admin":
    case "master":
      return "/admin";
    default:
      return "/settings";
  }
}
export function canAccessDashboard(role: unknown, target: DashboardRole) {
  return role === "master" || role === target;
}

// ======
// Avatar, Origin and OAuth Response
// ======
export function matchesAvatarSignature(bytes: Uint8Array, contentType: string) {
  const starts = (expected: number[]) =>
    expected.every((byte, index) => bytes[index] === byte);
  if (contentType === "image/png")
    return starts([137, 80, 78, 71, 13, 10, 26, 10]);
  if (contentType === "image/jpeg") return starts([255, 216, 255]);
  if (contentType === "image/gif")
    return (
      starts([71, 73, 70, 56]) && [55, 57].includes(bytes[4]) && bytes[5] === 97
    );
  if (contentType === "image/webp")
    return (
      starts([82, 73, 70, 70]) &&
      [87, 69, 66, 80].every((byte, index) => bytes[index + 8] === byte)
    );
  return false;
}
export function getCorsOrigins(value: string | null | undefined): string[] {
  const origin = normalizeOrigin(value);
  return origin ? [origin] : [];
}
export function getStringClaim(value: unknown) {
  return typeof value === "string" && value ? value : null;
}
export function getAudienceClaim(value: unknown) {
  if (typeof value === "string") return value;
  if (Array.isArray(value)) {
    return (
      value.find(
        (audience): audience is string => typeof audience === "string",
      ) ?? null
    );
  }

  return null;
}
function getOAuthClientMetadata(metadata: unknown) {
  const parsed = oauthClientMetadataSchema.safeParse(metadata);
  return parsed.success ? parsed.data : {};
}
export function formatSsoApplication(application: AdminSsoApplicationRecord) {
  const metadata = getOAuthClientMetadata(application.metadata);
  const commerceApplication = metadata.commerceApplication;
  return {
    id: application.id,
    commerceApplication:
      commerceApplication === "marketplace" ||
      commerceApplication === "restaurant"
        ? commerceApplication
        : null,
    clientId: application.clientId,
    name: application.name ?? application.clientId,
    centrallyManaged: application.referenceId === oauthManagementReference,
    description: metadata.description ?? null,
    environment: metadata.environment === "local" ? "local" : "production",
    homepageUrl: application.uri,
    icon: application.icon,
    redirectUris: application.redirectUris,
    postLogoutRedirectUris: application.postLogoutRedirectUris ?? [],
    backchannelLogoutUri: application.backchannelLogoutUri ?? null,
    clientCredentialsScopes: application.clientCredentialsScopes ?? [],
    scopes: application.scopes ?? [],
    grantTypes: application.grantTypes ?? [],
    responseTypes: application.responseTypes ?? [],
    public: application.public ?? false,
    requirePKCE: application.requirePKCE ?? true,
    tokenEndpointAuthMethod:
      application.tokenEndpointAuthMethod ??
      (application.public ? "none" : "client_secret_basic"),
    skipConsent: application.skipConsent ?? false,
    disabled: application.disabled ?? false,
    createdAt: application.createdAt ?? new Date(0),
    updatedAt: application.updatedAt ?? application.createdAt ?? new Date(0),
  };
}

// ======
// Team Member Response
// ======
export function formatCommerceTeamMembers<T extends { userId: string }>(
  members: T[],
  users: Array<{
    id: string;
    name: string;
    email: string;
    image: string | null;
  }>,
) {
  const byId = new Map(users.map((user) => [user.id, user]));
  return members.map((member) => ({
    ...member,
    user: byId.get(member.userId) ?? {
      id: member.userId,
      name: "Unavailable user",
      email: "",
      image: null,
    },
  }));
}

// Profile and OAuth registration
function getNameParts(value: unknown) {
  if (typeof value !== "string") return null;

  const parts = value.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return null;

  return {
    firstName: parts[0],
    lastName: parts.slice(1).join(" ") || undefined,
  };
}

export function synchronizeUserProfile<T extends Record<string, unknown>>(
  user: T,
) {
  const nameParts = getNameParts(user.name);
  return {
    ...user,
    ...(nameParts
      ? {
          firstName:
            typeof user.firstName === "string" && user.firstName.trim()
              ? user.firstName.trim()
              : nameParts.firstName,
          lastName:
            typeof user.lastName === "string" && user.lastName.trim()
              ? user.lastName.trim()
              : nameParts.lastName,
        }
      : {}),
  };
}

export function isOAuthRegistrationSession(
  createdAt: Date | string | undefined,
  issuedAt: string | null,
) {
  if (!createdAt || !issuedAt) return false;

  const created = new Date(createdAt).getTime();
  const issued = Number(issuedAt);

  return (
    Number.isFinite(created) && Number.isFinite(issued) && created >= issued
  );
}

// OAuth client and resource forms

function cleanList(values: string[]) {
  return Array.from(new Set(values.map((item) => item.trim()).filter(Boolean)));
}
export function toSsoApplicationFormState(
  application: SsoApplication,
): SsoApplicationFormState {
  return {
    id: application.id,
    commerceApplication: application.commerceApplication ?? null,
    clientId: application.clientId,
    name: application.name,
    environment: application.environment ?? "production",
    description: application.description ?? "",
    homepageUrl: application.homepageUrl ?? "",
    icon: application.icon ?? "",
    redirectUris: application.redirectUris,
    postLogoutRedirectUris: application.postLogoutRedirectUris,
    backchannelLogoutUri: application.backchannelLogoutUri ?? "",
    clientCredentialsScopes: application.clientCredentialsScopes ?? [],
    scopes: application.scopes,
    grantTypes: application.grantTypes,
    responseTypes: application.responseTypes,
    public: application.public,
    requirePKCE: application.requirePKCE,
    tokenEndpointAuthMethod: application.tokenEndpointAuthMethod,
    skipConsent: application.skipConsent,
    disabled: application.disabled,
  };
}
export function toSsoApplicationPayload(
  form: SsoApplicationFormState,
): SsoApplicationPayload {
  return {
    ...(form.clientId.trim() ? { clientId: form.clientId.trim() } : {}),
    name: form.name.trim(),
    commerceApplication: form.commerceApplication ?? null,
    environment: form.environment,
    description: form.description.trim() || null,
    homepageUrl: form.homepageUrl.trim() || null,
    icon: form.icon.trim() || null,
    redirectUris: cleanList(form.redirectUris),
    postLogoutRedirectUris: cleanList(form.postLogoutRedirectUris),
    backchannelLogoutUri:
      form.environment === "local"
        ? null
        : form.backchannelLogoutUri.trim() || null,
    clientCredentialsScopes: cleanList(form.clientCredentialsScopes),
    scopes: cleanList(form.scopes),
    grantTypes: cleanList(form.grantTypes),
    responseTypes: cleanList(form.responseTypes),
    public: form.tokenEndpointAuthMethod === "none",
    requirePKCE: form.requirePKCE,
    tokenEndpointAuthMethod: form.tokenEndpointAuthMethod.trim() || "none",
    skipConsent: form.skipConsent,
    disabled: form.disabled,
  };
}

export function toOAuthResourceFormState(
  resource?: OAuthResource,
): OAuthResourceFormState {
  return {
    application: resource?.application ?? "",
    identifier: resource?.identifier ?? "",
    name: resource?.name ?? "",
    accessTokenTtl: resource?.accessTokenTtl?.toString() ?? "",
    refreshTokenTtl: resource?.refreshTokenTtl?.toString() ?? "",
    signingAlgorithm:
      oauthSigningAlgorithms.find(
        (algorithm) => algorithm === resource?.signingAlgorithm,
      ) ?? "",
    signingKeyId: resource?.signingKeyId ?? "",
    allowedScopes: resource?.allowedScopes ?? [...oidcScopes],
    restrictScopes: resource ? resource.allowedScopes !== null : true,
    dpopBoundAccessTokensRequired:
      resource?.dpopBoundAccessTokensRequired ?? false,
    disabled: resource?.disabled ?? false,
  };
}
export function toOAuthResourcePayload(
  form: OAuthResourceFormState,
): OAuthResourcePayload {
  return {
    application: form.application.trim() || null,
    identifier: form.identifier.trim(),
    name: form.name.trim(),
    accessTokenTtl: form.accessTokenTtl.trim()
      ? Number(form.accessTokenTtl)
      : null,
    refreshTokenTtl: form.refreshTokenTtl.trim()
      ? Number(form.refreshTokenTtl)
      : null,
    signingAlgorithm: form.signingAlgorithm || null,
    signingKeyId: form.signingKeyId.trim() || null,
    allowedScopes: form.restrictScopes ? cleanList(form.allowedScopes) : null,
    dpopBoundAccessTokensRequired: form.dpopBoundAccessTokensRequired,
    disabled: form.disabled,
  };
}

// OTP email
export type EmailOtpType =
  "email-verification" | "forget-password" | "sign-in" | "change-email";

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function getEmailContent(type: EmailOtpType, otp: string) {
  switch (type) {
    case "forget-password":
      return {
        subject: `${otp} is your Gorth password reset code`,
        heading: "Reset your Gorth password",
        description:
          "Enter this six-digit code to continue resetting your password.",
      };
    case "sign-in":
      return {
        subject: `${otp} is your Gorth sign-in code`,
        heading: "Sign in to Gorth",
        description:
          "Enter this six-digit code to securely sign in to your account.",
      };
    case "change-email":
      return {
        subject: `${otp} is your Gorth email change code`,
        heading: "Confirm your new email address",
        description:
          "Enter this six-digit code to confirm your new email address.",
      };
    default:
      return {
        subject: `${otp} is your Gorth verification code`,
        heading: "Verify your email address",
        description:
          "Enter this six-digit code to finish creating your Gorth account.",
      };
  }
}

export function formatOtpEmail(type: EmailOtpType, otp: string) {
  const content = getEmailContent(type, otp);
  const safeOtp = escapeHtml(otp);
  return {
    subject: content.subject,
    text: `${content.description} Your code is ${otp}. It expires in 2 minutes. Never share this code with anyone.`,
    html: `
        <div style="margin:0;background:#f4f4f5;padding:32px 16px;font-family:Arial,sans-serif;color:#18181b">
          <div style="margin:0 auto;max-width:560px;border:1px solid #e4e4e7;border-radius:12px;background:#ffffff;padding:32px">
            <h1 style="margin:0 0 12px;font-size:24px">${content.heading}</h1>
            <p style="margin:0 0 24px;line-height:1.6;color:#52525b">${content.description}</p>
            <div style="margin:0 0 24px;border-radius:10px;background:#f4f4f5;padding:20px;text-align:center;font-size:32px;font-weight:700;letter-spacing:10px">${safeOtp}</div>
            <p style="margin:0;line-height:1.6;color:#71717a">This code expires in 2 minutes. Never share it with anyone. If you did not request it, you can safely ignore this email.</p>
          </div>
        </div>
      `,
  };
}
