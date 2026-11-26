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
import {
  rawGetCommerceRegistration,
  rawUpdateCommerceTeamRole,
} from "@/services/organization-access";
import { teamMemberRoleInput } from "@/schemas/team-member";
import {
  accessTokenAlgorithms,
  requireServerBearerInput,
} from "@/lib/auth/server/bearer";
export async function requireCommerceUser(request: Request, mutation = false) {
  const input = requireServerBearerInput(request, "server_request_required"),
    resource = request.headers.get("x-oauth-resource");
  if (!betterAuthUrl || !resource)
    throw rawCreateServiceError("commerce_resource_required", 400);
  const clientIdHeader = request.headers.get("x-oauth-client-id");
  if (!clientIdHeader)
    throw rawCreateServiceError("commerce_client_required", 403);
  const application = await rawGetCommerceRegistration(resource, clientIdHeader);
  const claims = await verifyAccessTokenRequest(input, {
    jwksUrl: new URL("/auth/jwks", betterAuthUrl).href,
    requiredScopes: [application + (mutation ? ":write" : ":read")],
    verifyOptions: {
      issuer: new URL("/auth", betterAuthUrl).href,
      audience: resource,
      typ: "at+jwt",
      algorithms: accessTokenAlgorithms,
      requiredClaims: ["sub", "iat", "exp", "iss", "aud"],
      maxTokenAge: 600,
      clockTolerance: 0,
    },
  });
  if (
    typeof claims.sub !== "string" ||
    claims.sub === clientIdHeader ||
    (claims.client_id ?? claims.azp) !== clientIdHeader ||
    typeof claims.iat !== "number" ||
    typeof claims.exp !== "number" ||
    claims.exp - claims.iat > 600 ||
    claims.exp <= claims.iat
  )
    throw rawCreateServiceError("invalid_user_token", 401);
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
