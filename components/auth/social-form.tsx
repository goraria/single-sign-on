"use client";

import React, { useState } from "react";
import { useSearchParams } from "next/navigation";

import { cn } from "@gorth-com/primitive/cores/cn";
import { additionalAccountAuth, authClient } from "@/lib/auth/client";
import { resolveInternalPath } from "@gorth-com/structure/utils/formatter";
import { defaultAuthRedirect } from "@/utils/constant";
import {
  buildLegacyDisabledPath,
  buildOAuthAuthorizePath,
  hasOAuthQuery,
  isExternalRedirect,
} from "@/utils/oauth";
import { Button } from "@gorth-com/primitive/custom/button";
import { useProgress } from "@gorth-com/primitive/hooks/use-progress";

export function SocialForm({
  className,
  addAccount = false,
  ...props
}: React.ComponentPropsWithoutRef<"div"> & { addAccount?: boolean }) {
  const [error, setError] = useState<string | null>(null);
  const { pending: isLoading, start, fail } = useProgress();
  const searchParams = useSearchParams();
  const next = searchParams.get("return_to") ?? defaultAuthRedirect;
  const oauthQuery = new URLSearchParams(searchParams.toString());
  const getCallbackURL = () => {
    if (hasOAuthQuery(oauthQuery)) {
      return new URL(
        addAccount
          ? `/auth/select-account?${oauthQuery.toString()}`
          : buildOAuthAuthorizePath(oauthQuery),
        window.location.origin,
      ).toString();
    }

    if (isExternalRedirect(next)) {
      return new URL(
        buildLegacyDisabledPath(),
        window.location.origin,
      ).toString();
    }

    return new URL(
      resolveInternalPath(next, defaultAuthRedirect),
      window.location.origin,
    ).toString();
  };

  const handleSocialLogin = async () => {
    if (!start()) return;
    setError(null);

    try {
      const { error } = await (
        addAccount ? additionalAccountAuth : authClient
      ).signIn.social({
        provider: "google",
        additionalParams: addAccount ? { prompt: "select_account" } : undefined,
        callbackURL: getCallbackURL(),
        errorCallbackURL: `${window.location.origin}/auth/error`,
      });

      if (error) {
        setError(error.message ?? "Google sign in failed");
        fail("Google sign in failed. Please try again.");
        return;
      }
    } catch (error: unknown) {
      setError(error instanceof Error ? error.message : "An error occurred");
      fail("Google sign in is unavailable. Please try again.");
    }
  };

  return (
    <div className={cn("grid gap-3", className)} {...props}>
      <div className="relative my-2">
        <div className="absolute inset-0 flex items-center">
          <span className="w-full border-t" />
        </div>
        <div className="relative flex justify-center text-xs uppercase">
          <span className="bg-card px-2 text-muted-foreground">
            Or continue with
          </span>
        </div>
      </div>
      {error && <p className="text-sm text-destructive">{error}</p>}
      <div className="flex flex-col gap-2">
        <Button
          type="button"
          className="w-full gap-3"
          variant="outline"
          disabled={isLoading}
          aria-busy={isLoading}
          onClick={() => void handleSocialLogin()}
        >
          <GoogleLogo />
          {isLoading ? "Redirecting..." : "Continue with Google"}
        </Button>
      </div>
    </div>
  );
}

function GoogleLogo() {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      className="size-5 shrink-0"
      fill="none"
      viewBox="0 0 16 16"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path
        d="M15.6823 8.18368C15.6823 7.63986 15.6382 7.0931 15.5442 6.55811H7.99829V9.63876H12.3194C12.1401 10.6323 11.564 11.5113 10.7203 12.0698V14.0687H13.2983C14.8122 12.6753 15.6823 10.6176 15.6823 8.18368Z"
        fill="#4285F4"
      />
      <path
        d="M7.99812 16C10.1558 16 11.9753 15.2915 13.3011 14.0687L10.7231 12.0698C10.0058 12.5578 9.07988 12.8341 8.00106 12.8341C5.91398 12.8341 4.14436 11.426 3.50942 9.53296H0.849121V11.5936C2.2072 14.295 4.97332 16 7.99812 16Z"
        fill="#34A853"
      />
      <path
        d="M3.50665 9.53295C3.17154 8.53938 3.17154 7.4635 3.50665 6.46993V4.4093H0.849292C-0.285376 6.66982 -0.285376 9.33306 0.849292 11.5936L3.50665 9.53295Z"
        fill="#FBBC04"
      />
      <path
        d="M7.99812 3.16589C9.13867 3.14825 10.241 3.57743 11.067 4.36523L13.3511 2.0812C11.9048 0.723121 9.98526 -0.0235266 7.99812 -1.02057e-05C4.97332 -1.02057e-05 2.2072 1.70493 0.849121 4.40932L3.50648 6.46995C4.13848 4.57394 5.91104 3.16589 7.99812 3.16589Z"
        fill="#EA4335"
      />
    </svg>
  );
}
