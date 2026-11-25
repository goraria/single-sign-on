import "server-only";
import { Hono } from "hono";
import { configureHono } from "@gorth-com/principle/configs/hono";
import { HTTPException } from "hono/http-exception";
import z from "@gorth-com/structure/cores/zod";
import { appUrl, isDevelopment, isProduction } from "@/utils/environment";
import { getCorsOrigins } from "@/utils/formatter";
import { DatabaseRateLimitStore } from "@/lib/rate-limit/database-store";
import { rawGetOAuthClientOrigins } from "@/models/oauth-client";
import { isServiceHealthPath } from "@/routes/shared";

import type { MiddlewareHandler, ErrorHandler, Handler, NotFoundHandler } from "hono";
import { every } from "hono/combine";
import { methodNotAllowed } from "hono/method-not-allowed";
const corsOrigins = getCorsOrigins(appUrl);
const isAuthPath = (path: string) =>
  path === "/auth" || path.startsWith("/auth/");
const isCorsOriginAllowed = async (origin: string, request: Request) =>
  Boolean(origin) &&
  (corsOrigins.includes(origin) ||
    (await rawGetOAuthClientOrigins(corsOrigins, request)).includes(
      origin,
    ));
const policies = new Hono();
configureHono(policies, {
  development: isDevelopment,
  logger: false,
  cors: {
    origin: async (origin, context) =>
      (await isCorsOriginAllowed(origin, context.req.raw)) ? origin : null,
    allowMethods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowHeaders: [
      "Content-Type",
      "Authorization",
      "X-Gorth-Client-Secret",
      "X-Gorth-Legacy-Sso",
      "X-Request-Id",
      "DPoP",
    ],
    exposeHeaders: [
      "Content-Length",
      "Deprecation",
      "Sunset",
      "Link",
      "X-Request-Id",
      "Server-Timing",
      "RateLimit-Limit",
      "RateLimit-Remaining",
      "RateLimit-Reset",
      "Retry-After",
      "WWW-Authenticate",
      "DPoP-Nonce",
    ],
    credentials: true,
    maxAge: 86400,
  },
  csrf: {
    origin: async (origin, context) =>
      await isCorsOriginAllowed(origin, context.req.raw),
    // Better Auth owns CSRF and origin validation for its protocol endpoints.
    skip: (context) => isAuthPath(context.req.path),
  },
  rateLimit: {
    store: new DatabaseRateLimitStore(),
    keyGenerator: (context) =>
      context.req.header("x-real-ip") ??
      context.req.header("x-forwarded-for")?.split(",").at(-1)?.trim() ??
      "unknown",
    // Better Auth limits native endpoints. Our timeout preparation endpoint
    // is outside its handler and must use the application's persistent limiter.
    skip: (context) =>
      (isAuthPath(context.req.path) &&
        context.req.path !== "/auth/oauth-timeout") ||
      ["/health", "/internal/demo/health"].includes(context.req.path) ||
      isServiceHealthPath(context.req.path),
  },
  bodyLimit: { maxSize: 10 * 1024 * 1024 },
  compress: false,
});
export const http: MiddlewareHandler = every(
  ...policies.routes.map((route) => route.handler),
);
export const httpError: ErrorHandler = (error, context) => {
  if (error instanceof HTTPException) {
    return error.getResponse();
  }

  if (error instanceof z.ZodError) {
    return context.json(
      {
        error: "Bad Request",
        message: "Invalid request",
      },
      400,
    );
  }

  console.error("[single-sign-on-error]", error);

  return context.json(
    {
      error: "Internal Server Error",
      message: isProduction ? "Something went wrong" : error.message,
    },
    500,
  );
};
export const httpNotFound: NotFoundHandler = (context) =>
  context.json(
    {
      error: "Not Found",
      message: `Route ${context.req.method} ${context.req.path} not found`,
    },
    404,
  );
export function httpMethods(app: Hono) {
  return methodNotAllowed({
    app,
    onMethodNotAllowed: (context, methods) =>
      context.json({ error: "method_not_allowed" }, 405, {
        Allow: methods.join(", "),
      }),
  });
}

// Reserve the endpoint so unsupported methods cannot reach another router.
export function httpEndpointFallback(...methods: string[]): Handler {
  const allow = [...methods, ...(methods.includes("GET") ? ["HEAD"] : []), "OPTIONS"]
    .sort()
    .join(", ");

  return (context) => {
    const status = context.req.method === "OPTIONS" ? 204 : 405;
    return new Response(null, { status, headers: { Allow: allow } });
  };
}
