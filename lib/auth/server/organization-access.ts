import "server-only";
import { verifyAccessTokenRequest } from "better-auth/oauth2";
import {
  APIError,
  createAuthEndpoint,
  sessionMiddleware,
} from "better-auth/api";
import { HTTPException } from "hono/http-exception";
import { betterAuthUrl } from "@/utils/environment";
import { rawCreateServiceError } from "@/models/index"
import { rawListEnabledCommerceAudiences } from "@/models/oauth-resource";
import {
  rawGetCommerceRegistration,
  rawUpdateCommerceTeamRole,
} from "@/services/organization-access";
import { teamMemberRoleInput } from "@/schemas/team-member";
import { requireServerBearerInput } from "@/modules/structure/bearer";
import { resourceJwtOptions } from "@gorth-com/structure/modules/auth/server/resource-jwt";
export async function requireCommerceUser(request: Request, mutation = false) {
  const input = requireServerBearerInput(
    request,
    "server_request_required",
    rawCreateServiceError,
  );
  if (!betterAuthUrl)
    throw rawCreateServiceError("commerce_resource_required", 503);
  const audiences = await rawListEnabledCommerceAudiences();
  if (!audiences.length)
    throw rawCreateServiceError("commerce_resource_required", 503);
  const claims = await verifyAccessTokenRequest(input, {
    jwksUrl: new URL("/auth/jwks", betterAuthUrl).href,
    verifyOptions: {
      ...resourceJwtOptions(new URL("/auth", betterAuthUrl).href, audiences[0]!, {
        requiredClaims: ["sub", "iat", "exp", "iss", "aud", "azp"],
        maxTokenAge: 600,
        clockTolerance: 0,
      }),
      audience: audiences,
    },
  });
  if (
    typeof claims.sub !== "string" ||
    typeof claims.azp !== "string" ||
    !claims.azp ||
    claims.sub === claims.azp ||
    typeof claims.iat !== "number" ||
    typeof claims.exp !== "number" ||
    claims.exp - claims.iat > 600 ||
    claims.exp <= claims.iat
  )
    throw rawCreateServiceError("invalid_user_token", 401);
  const tokenAudiences = Array.isArray(claims.aud) ? claims.aud : [claims.aud];
  const resources = audiences.filter((audience) => tokenAudiences.includes(audience));
  const [resource] = resources;
  if (!resource || resources.length !== 1)
    throw rawCreateServiceError("commerce_resource_required", 403);
  const application = await rawGetCommerceRegistration(resource, claims.azp);
  const scope = application + (mutation ? ":write" : ":read");
  if (typeof claims.scope !== "string" || !claims.scope.split(/\s+/).includes(scope))
    throw rawCreateServiceError("insufficient_scope", 403);
  return { subject: claims.sub, resource, sessionId: claims.sid };
}
export function commerceTeamAccess() {
  return {
    id: "commerce-team-access",
    schema: {
      teamMember: {
        fields: {
          role: {
            type: "string" as const,
            required: true,
            defaultValue: "member",
            input: false,
          },
        },
      },
    },
    endpoints: {
      updateCommerceTeamRole: createAuthEndpoint(
        "/organization/update-team-member-role",
        {
          method: "POST",
          body: teamMemberRoleInput,
          use: [sessionMiddleware],
        },
        async (ctx) => {
          try {
            return ctx.json(
              await rawUpdateCommerceTeamRole(
                ctx.context.session.user.id,
                ctx.body,
              ),
            );
          } catch (error) {
            if (error instanceof HTTPException) {
              const status =
                error.status === 403
                  ? "FORBIDDEN"
                  : error.status === 404
                    ? "NOT_FOUND"
                    : error.status === 409
                      ? "CONFLICT"
                      : "BAD_REQUEST";
              throw new APIError(status, { message: error.message });
            }
            throw error;
          }
        },
      ),
    },
  };
}
