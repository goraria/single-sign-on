import { Hono } from "hono";

import {
  actCreateSsoApplication,
  actRotateSsoApplicationCredential,
  actCreateUser,
  actDeleteSsoApplication,
  actGetSsoApplication,
  actGetUserById,
  actListOAuthConsents,
  actListOAuthResources,
  actListSessions,
  actListSsoApplications,
  actListUsers,
  actUpdateSsoApplication,
  actUpdateUser,
  actGetOAuthResource,
  actCreateOAuthResource,
  actUpdateOAuthResource,
  actDeleteOAuthResource,
  actListAuditLogs,
  actRevokeAdminSession,
  actRevokeAdminUserSessions,
  actRevokeOAuthConsent,
} from "@/controllers/admin";
import { requireAdmin } from "@/middlewares/admin";
import { auditAdminMutation } from "@/middlewares/admin-audit";
import { actRegisterMediaClient } from "@/controllers/media-client";
import { actListPlatformApplications, actUpdatePlatformApplications } from "@/controllers/platform-application";

import {
  actAdoptOAuthClient,
  actListOAuthScopeRevisions,
  actPublishOAuthScopeRevision,
} from "@/controllers/oauth-registry";
import {
  actListOAuthBindings,
  actLinkOAuthBinding,
  actUnlinkOAuthBinding,
} from "@/controllers/oauth-binding";

const route = new Hono();
route.post("/media-client", actRegisterMediaClient);
route.post(
  "/oauth/client/:id/management",
  requireAdmin(),
  auditAdminMutation("oauth-client", "oauth-client.adopt"),
  actAdoptOAuthClient,
);
route.get("/oauth/scope", requireAdmin(), actListOAuthScopeRevisions);
route.post(
  "/oauth/scope",
  requireAdmin(),
  auditAdminMutation("oauth-scope", "oauth-scope.publish"),
  actPublishOAuthScopeRevision,
);
route.get(
  "/oauth/client/:id/resource",
  requireAdmin(),
  actListOAuthBindings,
);
route.post(
  "/oauth/client/:id/resource/:resourceId",
  requireAdmin(),
  auditAdminMutation("client-resource"),
  actLinkOAuthBinding,
);
route.delete(
  "/oauth/client/:id/resource/:resourceId",
  requireAdmin(),
  auditAdminMutation("client-resource"),
  actUnlinkOAuthBinding,
);

route.get("/user", requireAdmin(), actListUsers);
route.post(
  "/oauth/client/:id/credential",
  requireAdmin(),
  auditAdminMutation("oauth-client", "oauth-client.credential.rotate"),
  actRotateSsoApplicationCredential,
);
route.get("/user/:id", requireAdmin(), actGetUserById);
route.post("/user", requireAdmin(), auditAdminMutation("user"), actCreateUser);
route.patch(
  "/user/:id",
  requireAdmin(),
  auditAdminMutation("user"),
  actUpdateUser,
);
route.get("/session", requireAdmin(), actListSessions);
route.delete(
  "/session/:id",
  requireAdmin(),
  auditAdminMutation("session"),
  actRevokeAdminSession,
);
route.delete(
  "/user/:id/session",
  requireAdmin(),
  auditAdminMutation("session", "session.revoke-all"),
  actRevokeAdminUserSessions,
);
route.get("/audit-log", requireAdmin(), actListAuditLogs);
route.get("/oauth/resource", requireAdmin(), actListOAuthResources);
route.get("/oauth/resource/:id", requireAdmin(), actGetOAuthResource);
route.get(
  "/oauth/resource/:id/platform-application",
  requireAdmin(),
  actListPlatformApplications,
);
route.post(
  "/oauth/resource/:id/platform-application",
  requireAdmin(),
  auditAdminMutation("oauth-resource", "platform-application.sync"),
  actUpdatePlatformApplications,
);
route.patch(
  "/oauth/resource/:id/platform-application",
  requireAdmin(),
  auditAdminMutation("oauth-resource", "platform-application.update"),
  actUpdatePlatformApplications,
);
route.post(
  "/oauth/resource",
  requireAdmin(),
  auditAdminMutation("oauth-resource"),
  actCreateOAuthResource,
);
route.patch(
  "/oauth/resource/:id",
  requireAdmin(),
  auditAdminMutation("oauth-resource"),
  actUpdateOAuthResource,
);
route.delete(
  "/oauth/resource/:id",
  requireAdmin(),
  auditAdminMutation("oauth-resource"),
  actDeleteOAuthResource,
);
route.get("/oauth/consent", requireAdmin(), actListOAuthConsents);
route.delete(
  "/oauth/consent/:id",
  requireAdmin(),
  auditAdminMutation("oauth-consent"),
  actRevokeOAuthConsent,
);
route.get("/oauth/client", requireAdmin(), actListSsoApplications);
route.get("/oauth/client/:id", requireAdmin(), actGetSsoApplication);
route.post(
  "/oauth/client",
  requireAdmin(),
  auditAdminMutation("sso-application"),
  actCreateSsoApplication,
);
route.patch(
  "/oauth/client/:id",
  requireAdmin(),
  auditAdminMutation("sso-application"),
  actUpdateSsoApplication,
);
route.delete(
  "/oauth/client/:id",
  requireAdmin(),
  auditAdminMutation("sso-application"),
  actDeleteSsoApplication,
);

export { route as adminRoute };
