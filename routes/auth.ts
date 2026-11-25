import { Hono } from "hono"
import { bodyLimit } from "hono/body-limit"

import { actSplat, actPrepareOAuthTimeout } from "@/controllers/auth"
import { actGetOAuthClientRedirectPolicy } from "@/controllers/sso"
import { requireSsoClient } from "@/middlewares/sso"

const route = new Hono()

route.post(
  "/oauth-timeout",
  bodyLimit({ maxSize: 16384 }),
  actPrepareOAuthTimeout
)
route.all("/*", actSplat)

export const ssoRoute = new Hono()
ssoRoute.post(
  "/oauth-client/redirect-policy",
  requireSsoClient(),
  actGetOAuthClientRedirectPolicy
)

export { route as authRoute }
