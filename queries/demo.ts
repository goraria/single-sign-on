"use client";

import {
  createMutationService,
  createQueryService,
} from "@gorth-com/primitive/utils/caller";
import type { ParamRequest, SearchRequest } from "@/utils/interface";

export const useServiceHealth = createMutationService<
  { status: number; body: unknown },
  `/external/${string}/health`
>({
  query: (url) => ({
    url,
    method: "GET",
    auth: false,
    toast: false,
    timeout: 15_000,
    validateStatus: () => true,
    responseHandler: ({ status, data }) => ({ status, body: data }),
  }),
  mutationOptions: { retry: false },
});

export const useHealthQuery = createQueryService<unknown, undefined>({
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

export const useParamQuery = createQueryService<unknown, ParamRequest>({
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

export const useSearchQuery = createQueryService<unknown, SearchRequest>({
  queryKey: ({ q }: SearchRequest) => ["demo", "query", q] as const,
  query: ({ q }: SearchRequest) => ({
    url: "/internal/demo/query",
    method: "GET",
    auth: false,
    params: { q },
  }),
  queryOptions: {
    enabled: false,
    retry: false,
  },
});

export const useGraphqlMutation = createMutationService<unknown, unknown>({
  query: (body: unknown) => ({
    url: "/internal/demo/graphql",
    method: "POST",
    auth: false,
    body,
  }),
});
