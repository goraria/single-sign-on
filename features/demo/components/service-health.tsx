"use client";

import { useRef, useState } from "react";
import { Badge } from "@gorth-com/primitive/default/badge";
import { Button } from "@gorth-com/primitive/default/button";
import { useHealthServicesQuery, useServiceHealth } from "@/queries/demo";

interface HealthResult {
  status?: number;
  duration: number;
  body: unknown;
}

export function ServiceHealth() {
  const { mutateAsync } = useServiceHealth();
  const { refetch, isError } = useHealthServicesQuery(undefined);
  const running = useRef(false);
  const [pending, setPending] = useState(false);
  const [healthPaths, setHealthPaths] = useState<`/external/${string}/health`[] | null>(null);
  const [results, setResults] = useState<
    Partial<Record<`/external/${string}/health`, HealthResult>>
  >({});

  async function fetchHealth() {
    if (running.current) return;
    running.current = true;
    setPending(true);
    setHealthPaths(null);
    setResults({});

    try {
      const { data: services, isError: failed } = await refetch();
      if (failed || !services) return;
      const paths = services.map((service) => `/external/${encodeURIComponent(service)}/health` as const);
      setHealthPaths(paths);
      await Promise.all(
        paths.map(async (path) => {
          const started = performance.now();
          const result = await mutateAsync(path).catch((error: unknown) => ({
            status: undefined,
            body: {
              error: error instanceof Error ? error.message : "Request failed",
            },
          }));
          setResults((previous) => ({
            ...previous,
            [path]: {
              ...result,
              duration: Math.round(performance.now() - started),
            },
          }));
        }),
      );
    } finally {
      running.current = false;
      setPending(false);
    }
  }

  return (
    <aside
      aria-labelledby="service-health-title"
      className="min-w-0 space-y-4 border-t p-6 lg:border-t-0 lg:border-l"
    >
      <div className="flex items-center justify-between gap-4">
        <h2 id="service-health-title" className="font-medium">
          Service health
        </h2>
        <Button
          type="button"
          onClick={() => void fetchHealth()}
          disabled={pending}
        >
          {pending ? "Fetching…" : "Fetch"}
        </Button>
      </div>
      {isError && (
        <p role="alert" className="text-sm text-destructive">Could not load services.</p>
      )}
      {healthPaths?.length === 0 && (
        <p className="text-sm text-muted-foreground">No services registered.</p>
      )}
      <ul className="space-y-3" aria-busy={pending}>
        {healthPaths?.map((path) => {
          const result = results[path];
          const status = result?.status;
          const ok = status !== undefined && status >= 200 && status < 300;

          return (
            <li key={path} className="space-y-2 rounded-md border p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="wrap-anywhere font-mono text-xs">
                  GET {path}
                </span>
                {result ? (
                  <Badge variant={ok ? "secondary" : "destructive"}>
                    {status === undefined ? "Request failed" : `HTTP ${status}`}
                  </Badge>
                ) : (
                  <span className="text-xs text-muted-foreground">
                    {pending ? "Fetching…" : "Not fetched"}
                  </span>
                )}
              </div>
              {result && (
                <>
                  <p className="text-xs text-muted-foreground">
                    {result.duration} ms
                  </p>
                  <pre className="max-h-72 overflow-auto rounded bg-muted p-3 text-xs">
                    {typeof result.body === "string"
                      ? result.body
                      : JSON.stringify(result.body ?? null, null, 2)}
                  </pre>
                </>
              )}
            </li>
          );
        })}
      </ul>
    </aside>
  );
}
