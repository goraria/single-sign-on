import "server-only";

import type { OAuthProviderExtension } from "@better-auth/oauth-provider";
import { APIError } from "better-auth/api";

export function createPlatformApplicationClaimExtension(
  clientId: string | undefined,
): OAuthProviderExtension {
  return {
    claims: {
      accessToken: ({ client, grantType, scopes }) => {
        if (!scopes.includes("service:sso:read") && !scopes.includes("service:sso:write"))
          return {};

        // Better Auth merges resource custom claims after extension claims.
        // Reserve management scopes at issuance so a resource cannot authorize another client.
        if (!clientId || client.clientId !== clientId || grantType !== "client_credentials")
          throw new APIError("BAD_REQUEST", { error: "invalid_scope" });

        return { "urn:gorth:platform-application:management": true };
      },
    },
  };
}
