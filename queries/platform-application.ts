"use client";

import { createMutation, createQuery } from "@gorth-com/primitive/utils/fetcher";
import { oauthResourcesQueryKey } from "@/queries/admin";
import type { PlatformApplication, PlatformApplicationChange } from "@/utils/interface";

export const platformApplicationsQueryKey = (resourceId: string) =>
  [...oauthResourcesQueryKey, resourceId, "platform-application"] as const;

const endpoint = (resourceId: string) =>
  `/internal/admin/oauth/resource/${encodeURIComponent(resourceId)}/platform-application`;

export const usePlatformApplications = createQuery<
  { items: PlatformApplication[] },
  string
>({
  queryKey: platformApplicationsQueryKey,
  query: (resourceId) => ({
    url: endpoint(resourceId),
    method: "GET",
    baseURL: null,
    credentials: "include",
    cache: "no-store",
  }),
  queryOptions: {
    retry: false,
    refetchOnWindowFocus: false,
  },
});

export const useUpdatePlatformApplications = createMutation<
  { items: PlatformApplication[] },
  { resourceId: string; change: PlatformApplicationChange }
>({
  query: ({ resourceId, change }) => ({
    url: endpoint(resourceId),
    method: "sync" in change ? "POST" : "PATCH",
    baseURL: null,
    credentials: "include",
    cache: "no-store",
    body: change,
  }),
});
