"use client";

import {
  createMutationService,
  createQueryService,
  type CallerError,
} from "@gorth-com/primitive/utils/caller";
import { toast } from "@gorth-com/primitive/custom/toast";
import type {
  SsoApplication,
  SsoApplicationPayload,
  SsoApplicationsRequest,
  AdminUser,
  AdminUsersRequest,
  AdminUserPayload,
  AdminSession,
  OAuthResource,
  OAuthResourcePayload,
  OAuthResourcesRequest,
  OAuthConsent,
  AdminSecurityRequest,
  AdminAuditLog,
  OAuthScopeRegistry,
  AdminUserPatch,
  PageResult,
  UpdateRequest,
} from "@/utils/interface";

export const ssoApplicationsQueryKey = ["admin", "sso-application"] as const;
export const usersQueryKey = ["admin", "user"] as const;
export const sessionsQueryKey = ["admin", "session"] as const;
export const oauthResourcesQueryKey = ["admin", "oauth-resource"] as const;
export const oauthConsentsQueryKey = ["admin", "oauth-consent"] as const;
export const auditLogsQueryKey = ["admin", "audit-log"] as const;

const ssoApplicationListKey = [...ssoApplicationsQueryKey, "list"] as const;
const oauthResourceListKey = [...oauthResourcesQueryKey, "list"] as const;

function notifyOAuthQueryError(error: CallerError) {
  if (
    error.code === "ERR_CANCELED" ||
    (error.cause instanceof Error && error.cause.name === "AbortError")
  ) {
    return;
  }
  toast.add({ type: "error", description: error.message });
}

export const useSsoApplicationsQuery = createQueryService<
  PageResult<SsoApplication>,
  SsoApplicationsRequest
>({
  queryKey: (request) => [...ssoApplicationListKey, request] as const,
  query: (request) => ({
    url: "/internal/admin/oauth/client",
    method: "GET",
    baseURL: null,
    credentials: "include",
    onError: notifyOAuthQueryError,
    params: request,
  }),
  queryOptions: {
    staleTime: 60_000,
    gcTime: 10 * 60_000,
    refetchOnWindowFocus: false,
    placeholderData: (previousData) => previousData,
  },
});

export const useSsoApplicationQuery = createQueryService<
  SsoApplication,
  string
>({
  queryKey: (id) => [...ssoApplicationsQueryKey, id] as const,
  query: (id) => ({
    url: `/internal/admin/oauth/client/${encodeURIComponent(id)}`,
    method: "GET",
    baseURL: null,
    credentials: "include",
    onError: notifyOAuthQueryError,
  }),
  queryOptions: (id) => ({ enabled: Boolean(id) }),
});

export const useUsersQuery = createQueryService<
  PageResult<AdminUser>,
  AdminUsersRequest
>({
  queryKey: (request) => [...usersQueryKey, request] as const,
  query: (request) => ({
    url: "/internal/admin/user",
    method: "GET",
    baseURL: null,
    credentials: "include",
    params: request,
  }),
  queryOptions: {
    staleTime: 60_000,
    gcTime: 10 * 60_000,
    refetchOnWindowFocus: false,
    placeholderData: (previousData) => previousData,
  },
});

export const useUserQuery = createQueryService<AdminUser, string>({
  queryKey: (id) => [...usersQueryKey, id] as const,
  query: (id) => ({
    url: `/internal/admin/user/${encodeURIComponent(id)}`,
    method: "GET",
    baseURL: null,
    credentials: "include",
  }),
  queryOptions: (id) => ({ enabled: Boolean(id) }),
});

export const useCreateUserMutation = createMutationService<
  AdminUser,
  AdminUserPayload
>({
  query: (body) => ({
    url: "/internal/admin/user",
    method: "POST",
    baseURL: null,
    credentials: "include",
    body,
  }),
  invalidates: [usersQueryKey, auditLogsQueryKey],
});

export const useUpdateUserMutation = createMutationService<
  AdminUser,
  UpdateRequest<AdminUserPatch>
>({
  query: ({ id, payload }) => ({
    url: `/internal/admin/user/${encodeURIComponent(id)}`,
    method: "PATCH",
    baseURL: null,
    credentials: "include",
    body: payload,
  }),
  invalidates: [usersQueryKey, auditLogsQueryKey],
});

export const useAdminSessionsQuery = createQueryService<
  PageResult<AdminSession>,
  AdminSecurityRequest
>({
  queryKey: (request) => [...sessionsQueryKey, request],
  query: (request) => ({
    url: "/internal/admin/session",
    method: "GET",
    baseURL: null,
    credentials: "include",
    params: request,
  }),
});

export const useOAuthResourcesQuery = createQueryService<
  PageResult<OAuthResource>,
  OAuthResourcesRequest
>({
  queryKey: (request) => [...oauthResourceListKey, request] as const,
  query: (request) => ({
    url: "/internal/admin/oauth/resource",
    method: "GET",
    baseURL: null,
    credentials: "include",
    onError: notifyOAuthQueryError,
    params: request,
  }),
  queryOptions: {
    staleTime: 60_000,
    gcTime: 10 * 60_000,
    refetchOnWindowFocus: false,
    placeholderData: (previousData) => previousData,
  },
});

export const useOAuthResourceQuery = createQueryService<OAuthResource, string>({
  queryKey: (id) => [...oauthResourcesQueryKey, id] as const,
  query: (id) => ({
    url: `/internal/admin/oauth/resource/${encodeURIComponent(id)}`,
    method: "GET",
    baseURL: null,
    credentials: "include",
    onError: notifyOAuthQueryError,
  }),
  queryOptions: (id) => ({ enabled: Boolean(id) }),
});

export const useCreateOAuthResourceMutation = createMutationService<
  OAuthResource,
  OAuthResourcePayload
>({
  query: (body) => ({
    url: "/internal/admin/oauth/resource",
    method: "POST",
    baseURL: null,
    credentials: "include",
    toast: true,
    body,
  }),
  invalidates: [oauthResourcesQueryKey, auditLogsQueryKey],
});

export const useUpdateOAuthResourceMutation = createMutationService<
  OAuthResource,
  UpdateRequest<OAuthResourcePayload>
>({
  query: ({ id, payload }) => ({
    url: `/internal/admin/oauth/resource/${encodeURIComponent(id)}`,
    method: "PATCH",
    baseURL: null,
    credentials: "include",
    toast: true,
    body: payload,
  }),
  invalidates: [oauthResourcesQueryKey, auditLogsQueryKey],
});

export const useDeleteOAuthResourceMutation = createMutationService<
  { id: string },
  string
>({
  query: (id) => ({
    url: `/internal/admin/oauth/resource/${encodeURIComponent(id)}`,
    method: "DELETE",
    baseURL: null,
    credentials: "include",
    toast: {
      success: "OAuth resource deleted successfully.",
      error: "Unable to delete OAuth resource.",
    },
  }),
  invalidates: [oauthResourceListKey, auditLogsQueryKey],
});

export const useOAuthConsentsQuery = createQueryService<
  PageResult<OAuthConsent>,
  AdminSecurityRequest
>({
  queryKey: (request) => [...oauthConsentsQueryKey, request],
  query: (request) => ({
    url: "/internal/admin/oauth/consent",
    method: "GET",
    baseURL: null,
    credentials: "include",
    onError: notifyOAuthQueryError,
    params: request,
  }),
});

export const useAuditLogsQuery = createQueryService<
  PageResult<AdminAuditLog>,
  AdminSecurityRequest
>({
  queryKey: (request) => [...auditLogsQueryKey, request],
  query: (request) => ({
    url: "/internal/admin/audit-log",
    method: "GET",
    baseURL: null,
    credentials: "include",
    params: request,
  }),
});
export const useRevokeAdminSessionMutation = createMutationService<
  { id: string },
  string
>({
  query: (id) => ({
    url: `/internal/admin/session/${encodeURIComponent(id)}`,
    method: "DELETE",
    baseURL: null,
    credentials: "include",
  }),
  invalidates: [sessionsQueryKey, auditLogsQueryKey],
});
export const useRevokeAdminUserSessionsMutation = createMutationService<
  { userId: string },
  string
>({
  query: (id) => ({
    url: `/internal/admin/user/${encodeURIComponent(id)}/session`,
    method: "DELETE",
    baseURL: null,
    credentials: "include",
  }),
  invalidates: [sessionsQueryKey, auditLogsQueryKey],
});
export const useRevokeOAuthConsentMutation = createMutationService<
  { id: string },
  string
>({
  query: (id) => ({
    url: `/internal/admin/oauth/consent/${encodeURIComponent(id)}`,
    method: "DELETE",
    baseURL: null,
    credentials: "include",
    toast: {
      success: "Consent and stored grants revoked. JWTs may remain valid until expiry.",
      error: "Unable to revoke OAuth consent.",
    },
  }),
  invalidates: [oauthConsentsQueryKey, auditLogsQueryKey],
});

const oauthClientErrorToast = { error: "Something went wrong" };

export const useCreateSsoApplicationMutation = createMutationService<
  SsoApplication,
  SsoApplicationPayload
>({
  query: (body) => ({
    url: "/internal/admin/oauth/client",
    method: "POST",
    baseURL: null,
    credentials: "include",
    toast: true,
    body,
  }),
  invalidates: [ssoApplicationsQueryKey, auditLogsQueryKey],
});

export const useUpdateSsoApplicationMutation = createMutationService<
  SsoApplication,
  UpdateRequest<SsoApplicationPayload>
>({
  query: ({ id, payload }) => ({
    url: `/internal/admin/oauth/client/${encodeURIComponent(id)}`,
    method: "PATCH",
    baseURL: null,
    credentials: "include",
    toast: oauthClientErrorToast,
    body: payload,
  }),
  invalidates: [ssoApplicationsQueryKey, auditLogsQueryKey],
});

export const useDeleteSsoApplicationMutation = createMutationService<
  { id: string },
  string
>({
  query: (id) => ({
    url: `/internal/admin/oauth/client/${encodeURIComponent(id)}`,
    method: "DELETE",
    baseURL: null,
    credentials: "include",
    toast: {
      success: "OAuth client deleted successfully.",
      error: "Unable to delete OAuth client.",
    },
  }),
  invalidates: [ssoApplicationListKey, auditLogsQueryKey],
});

// Native Better Auth owns generation, hashing, authorization and rotation.
export const useRotateSsoApplicationCredentialMutation = createMutationService<
  { id: string; clientId: string; clientSecret: string },
  { id: string }
>({
  query: ({ id }) => ({
    url: `/internal/admin/oauth/client/${encodeURIComponent(id)}/credential`,
    method: "POST",
    toast: oauthClientErrorToast,
    body: {},
  }),
});

export const useOAuthScopeRegistryQuery = createQueryService<
  OAuthScopeRegistry,
  void
>({
  queryKey: () => ["admin", "oauth/scope"],
  query: () => ({
    url: "/internal/admin/oauth/scope",
    baseURL: null,
    credentials: "include",
    onError: notifyOAuthQueryError,
  }),
});
export const usePublishOAuthScopeMutation = createMutationService<
  unknown,
  { baseRevision: number; scopes: string[] }
>({
  query: (body) => ({
    url: "/internal/admin/oauth/scope",
    method: "POST",
    body,
    baseURL: null,
    credentials: "include",
    toast: { success: "OAuth scope revision published." },
  }),
  invalidates: [["admin", "oauth/scope"], auditLogsQueryKey],
});
export const useOAuthBindingsQuery = createQueryService<
  { resourceIdentifier: string }[],
  string
>({
  queryKey: (id) => ["admin", "client-resource", id],
  query: (id) => ({
    url: `/internal/admin/oauth/client/${encodeURIComponent(id)}/resource`,
    baseURL: null,
    credentials: "include",
    onError: notifyOAuthQueryError,
  }),
});
export const useChangeOAuthBindingMutation = createMutationService<
  unknown,
  { id: string; resourceId: string; linked: boolean }
>({
  query: ({ id, resourceId, linked }) => ({
    url: `/internal/admin/oauth/client/${encodeURIComponent(id)}/resource/${encodeURIComponent(resourceId)}`,
    method: linked ? "POST" : "DELETE",
    baseURL: null,
    credentials: "include",
    toast: {
      success: linked ? "Protected resource linked." : "Protected resource unlinked.",
    },
  }),
  invalidates: [["admin", "client-resource"], auditLogsQueryKey],
});

export const useAdoptOAuthClientMutation = createMutationService<
  { id: string },
  string
>({
  query: (id) => ({
    url: `/internal/admin/oauth/client/${encodeURIComponent(id)}/management`,
    method: "POST",
    baseURL: null,
    credentials: "include",
  }),
  invalidates: [ssoApplicationsQueryKey, auditLogsQueryKey],
});
