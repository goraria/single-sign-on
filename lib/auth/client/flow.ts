import { authClient, additionalAccountAuth } from "@/lib/auth/client";
import { signInSchema, usernameSchema } from "@/schemas/auth";
import type { z } from "@gorth-com/structure/cores/zod";
import type { PendingVerification } from "@/utils/interface";

// Only UI dispatch lives here; credential verification, cookies and sessions
// remain owned by Better Auth. Do not resolve a username to an email ourselves.
export async function signInWithIdentifier(
  value: z.infer<typeof signInSchema>,
  callbackURL: string,
  addAccount = false,
) {
  const client = addAccount ? additionalAccountAuth : authClient;
  const identifier = value.identifier.trim();
  const options = {
    password: value.password,
    rememberMe: value.rememberMe,
    callbackURL,
  };

  return identifier.includes("@")
    ? await client.signIn.email({ ...options, email: identifier })
    : await client.signIn.username({ ...options, username: identifier });
}

export async function getUsernameAvailabilityError(
  value: string,
  signal?: AbortSignal,
  currentUsername?: string | null,
) {
  if (signal?.aborted) return undefined;
  const parsed = usernameSchema.safeParse(value);
  if (!parsed.success) return parsed.error.issues[0]?.message;
  // The native availability endpoint reports the current user's name as taken.
  // An unchanged profile does not need an availability query.
  if (parsed.data === currentUsername) return undefined;

  try {
    const { data, error } = await authClient.isUsernameAvailable(
      { username: parsed.data },
      { signal },
    );
    if (signal?.aborted) return undefined;
    if (error) return error.message ?? "Unable to check username availability.";
    if (!data) return "Unable to check username availability.";
    return data.available ? undefined : "This username is already taken.";
  } catch {
    if (signal?.aborted) return undefined;
    return "Unable to check username availability. Please try again.";
  }
}

export async function continueOAuthRegistration(oauthQuery: string) {
  const result = await authClient.oauth2.continue({
    created: true,
    oauth_query: oauthQuery,
  });

  if (result.error) {
    throw new Error(result.error.message ?? "Unable to continue OAuth sign up");
  }

  const data = result.data as { redirect_uri?: string; url?: string } | null;
  const redirectUrl = data?.url ?? data?.redirect_uri;

  if (!redirectUrl) {
    throw new Error("OAuth sign up did not return a redirect URL");
  }

  window.location.assign(redirectUrl);
}

export type VerificationType = "email-verification" | "forget-password";
export type VerificationSource = "sign-up" | "sign-in" | "forgot-password";

let pendingVerification: PendingVerification | null = null;

export function setPendingVerification(
  value: Omit<PendingVerification, "verifiedOtp">,
) {
  pendingVerification = {
    ...value,
    email: value.email.trim().toLowerCase(),
    verifiedOtp: null,
  };
}

export function getPendingVerification() {
  return pendingVerification;
}

export function setPendingVerificationOtp(otp: string) {
  if (!pendingVerification) return;

  pendingVerification = {
    ...pendingVerification,
    verifiedOtp: otp,
  };
}

export function clearPendingVerification() {
  pendingVerification = null;
}
