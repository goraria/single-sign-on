"use client";

import {
  createMutation,
  createQuery,
} from "@gorth-com/primitive/utils/fetcher";
import { useMutation } from "@gorth-com/primitive/cores/tanstack/query";
import { callResponse } from "@gorth-com/primitive/utils/caller";
import type { ParamRequest } from "@gorth-com/structure/utils/interface";
import type { SearchRequest } from "@/utils/interface";

export function useServiceHealth() {
  return useMutation({
    async mutationFn(url: `/external/${string}/health`) {
      const response = await callResponse({ url, timeout: 15_000 });
      const body = response.headers.get("content-type")?.includes("application/json")
        ? await response.json()
        : await response.text();
      return { status: response.status, body };
    },
    retry: false,
  });
}

export const useHealthServicesQuery = createQuery<string[], undefined>({
  queryKey: ["demo", "service"] as const,
  query: {
    url: "/internal/demo/service",
    method: "GET",
    auth: false,
  },
  queryOptions: {
    enabled: false,
    retry: false,
  },
});

export const useHealthQuery = createQuery<unknown, undefined>({
  queryKey: ["demo", "health"] as const,
  query: {
    url: "/internal/demo/health",
    method: "GET",
    auth: false,
  },
  queryOptions: {
    enabled: false,
    retry: false,
  },
});

export const useParamQuery = createQuery<unknown, ParamRequest>({
  queryKey: ({ id }: ParamRequest) => ["demo", "param", id] as const,
  query: ({ id }: ParamRequest) => ({
    url: `/internal/demo/param/${encodeURIComponent(id)}`,
    method: "GET",
    auth: false,
  }),
  queryOptions: {
    enabled: false,
    retry: false,
  },
});

export const useSearchQuery = createQuery<unknown, SearchRequest>({
  queryKey: ({ q }: SearchRequest) => ["demo", "query", q] as const,
  query: ({ q }: SearchRequest) => ({
    url: "/internal/demo/query",
    method: "GET",
    auth: false,
    query: { q },
  }),
  queryOptions: {
    enabled: false,
    retry: false,
  },
});

export const useGraphqlMutation = createMutation<unknown, unknown>({
  query: (body: unknown) => ({
    url: "/internal/demo/graphql",
    method: "POST",
    auth: false,
    body,
  }),
});
