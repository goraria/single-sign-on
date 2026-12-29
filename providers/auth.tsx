"use client";

import { type PropsWithChildren, useCallback, useMemo } from "react";
import { useRouter } from "@gorth-com/primitive/cores/progress/next";
import { useProgress } from "@gorth-com/primitive/hooks/use-progress";
import { AuthContext } from "@/hooks/use-auth";
import { authClient } from "@/lib/auth/client";
import { logoutCurrentBrowserAccount } from "@/queries/browser-account";
import { resolveInternalPath } from "@gorth-com/structure/utils/formatter";
import { defaultAuthRedirect } from "@/utils/constant";
import type { AuthContextProps, AuthUser } from "@/utils/interface";

export function AuthProvider({ children }: PropsWithChildren) {
  const router = useRouter();
  const { run } = useProgress();
  const session = authClient.useSession();
  const account = (session.data?.user as AuthUser | undefined) ?? null;
  const sessionCreatedAt = session.data?.session.createdAt ?? null;

  const refresh = useCallback(async () => {
    await session.refetch();
  }, [session]);

  const login = useCallback(
    (returnTo = defaultAuthRedirect) => {
      const target = resolveInternalPath(returnTo, defaultAuthRedirect);
      router.push(`/auth/sign-in?return_to=${encodeURIComponent(target)}`);
    },
    [router],
  );

  const register = useCallback(
    (returnTo = defaultAuthRedirect) => {
      const target = resolveInternalPath(returnTo, defaultAuthRedirect);
      router.push(`/auth/sign-up?return_to=${encodeURIComponent(target)}`);
    },
    [router],
  );

  const logout = useCallback(
    async (returnTo = "/") => {
      await run(
        async () => {
          await logoutCurrentBrowserAccount();
          window.location.replace(resolveInternalPath(returnTo, "/"));
        },
        {
          keepUntilNavigation: true,
          errorMessage: "Sign out is unavailable. Please try again.",
        },
      );
    },
    [run],
  );

  const value = useMemo<AuthContextProps>(
    () => ({
      account,
      sessionCreatedAt,
      loading: session.isPending,
      error: session.error ?? null,
      authenticated: Boolean(account),
      refresh,
      login,
      register,
      logout,
    }),
    [
      account,
      login,
      logout,
      refresh,
      register,
      sessionCreatedAt,
      session.error,
      session.isPending,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function Auth({ children }: PropsWithChildren) {
  return <AuthProvider>{children}</AuthProvider>;
}
