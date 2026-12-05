import "server-only";
import { AsyncLocalStorage } from "node:async_hooks";
import { randomBytes } from "node:crypto";
import { generateRandomString } from "better-auth/crypto";

const requestedClientId = new AsyncLocalStorage<string | undefined>();
export function withRequestedOAuthClientId<T>(
  id: string | undefined,
  operation: () => T,
): T {
  return requestedClientId.run(id, operation);
}
export function generateOAuthClientId() {
  return requestedClientId.getStore() ?? randomBytes(24).toString("base64url");
}
export function generateOAuthClientSecret() {
  return generateRandomString(32, "A-Z", "a-z", "0-9");
}
