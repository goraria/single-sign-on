import "server-only";

import { createMiddleware } from "hono/factory";

import { authServer } from "@/lib/auth/server/index";

export function requireAuth({
  disableCookieCache = true,
}: {
  disableCookieCache?: boolean;
} = {}) {
  return createMiddleware(async (context, next) => {
    const session = await authServer.api.getSession({
      headers: context.req.raw.headers,
      query: { disableCookieCache, disableRefresh: true },
    });

    if (!session) {
      return context.json({ error: "Unauthorized" }, 401);
    }

    await next();
  });
}
