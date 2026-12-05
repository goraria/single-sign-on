"use client";

import { authClient } from "@/lib/auth/client";
import { fetcher } from "@gorth-com/primitive/utils/fetcher";
import { isLoopbackUrl, parseHttpUrl } from "@/utils/formatter";
import type { BrowserAccount, OAuthTimeout } from "@/utils/interface";

export function prepareOAuthTimeout(oauthQuery: string, signal: AbortSignal) {
  return fetcher<OAuthTimeout>({
    url: "/auth/oauth-timeout",
    method: "POST",
    baseURL: null,
    auth: false,
    toast: false,
    credentials: "include",
    cache: "no-store",
    timeout: 10_000,
    signal,
    body: { oauth_query: oauthQuery },
  });
}

export function listBrowserAccounts(signal?: AbortSignal) {
  return fetcher<{ accounts: BrowserAccount[] }>({
    url: "/auth/browser-account",
    method: "GET",
    baseURL: null,
    auth: false,
    toast: false,
    credentials: "include",
    cache: "no-store",
    signal,
  });
}

export function changeBrowserAccount(
  operation: "switch" | "revoke",
  sessionId: string,
) {
  return fetcher<{ ok: boolean }>({
    url: "/auth/browser-account",
    method: "POST",
    baseURL: null,
    auth: false,
    toast: false,
    credentials: "include",
    body: { operation, sessionId },
  });
}

export async function logoutCurrentBrowserAccount() {
  const { accounts } = await listBrowserAccounts();
  const current = accounts.find((item) => item.active);
  if (current) await changeBrowserAccount("revoke", current.sessionId);
}

export async function logoutAllBrowserAccounts() {
  const result = await authClient.signOut();
  if (result.error) throw new Error("Unable to sign out of all accounts");
}

export async function continueAccountSelection(oauthQuery: string) {
  const result = await authClient.oauth2.continue({
    selected: true,
    oauth_query: oauthQuery,
  });
  if (result.error) throw new Error("Unable to continue account selection");
  const data = result.data as { url?: string; redirect_uri?: string } | null;
  const target = parseHttpUrl(
    data?.url ?? data?.redirect_uri ?? "",
    window.location.origin,
  );
  if (
    !target ||
    target.username ||
    target.password ||
    (target.protocol !== "https:" && !isLoopbackUrl(target))
  )
    throw new Error("Invalid authorization redirect");
  window.location.assign(target.href);
}
