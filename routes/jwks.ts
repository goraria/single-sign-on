import { Hono } from "hono"
import { actGetApplicationDirectory } from "@/controllers/application-directory"

import {
  actOauthAuthorizationServerMetadata,
  actOpenIdConfigurationMetadata,
} from "@/controllers/auth"

const route = new Hono()
route.get("/gorth-application", actGetApplicationDirectory)

route.get(
  "/oauth-authorization-server/auth",
  actOauthAuthorizationServerMetadata
)
route.get("/oauth-authorization-server", actOauthAuthorizationServerMetadata)
route.get("/openid-configuration", actOpenIdConfigurationMetadata)

export { route as jwksRoute }
