"use client";

import {
  createMutation,
  createQuery,
} from "@gorth-com/primitive/utils/fetcher";
import type { AccountSession } from "@/utils/interface";

export const accountSessionsQueryKey = ["account", "sessions"] as const;

export const useAccountSessionsQuery = createQuery<
  AccountSession[],
  undefined
>({
  queryKey: accountSessionsQueryKey,
  query: {
    url: "/auth/list-sessions",
    method: "GET",
    baseURL: null,
    credentials: "include",
    auth: false,
  },
});

export const useRevokeSessionMutation = createMutation<null, string>({
  query: (token) => ({
    url: "/auth/revoke-session",
    method: "POST",
    baseURL: null,
    credentials: "include",
    auth: false,
    body: { token },
  }),
  invalidates: [accountSessionsQueryKey],
});
