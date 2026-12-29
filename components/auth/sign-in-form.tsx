"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "@gorth-com/primitive/cores/tanstack/form";
import { Asterisk, Loader2, LogIn } from "@gorth-com/primitive/cores/lucide";

import { PasswordInput } from "@gorth-com/primitive/custom/input-password";
import { SocialForm } from "@/components/auth/social-form";
import { useAuth } from "@/hooks/use-auth";
import { useProgress } from "@gorth-com/primitive/hooks/use-progress";
import {
  setPendingVerification,
  signInWithIdentifier,
} from "@/lib/auth/client/flow";
import { signInSchema } from "@/schemas/auth";
import {
  buildLegacyDisabledPath,
  buildOAuthAuthorizePath,
  hasOAuthQuery,
  isExternalRedirect,
} from "@/utils/oauth";
import { resolveInternalPath } from "@gorth-com/structure/utils/formatter";
import { defaultAuthRedirect } from "@/utils/constant";
import { Button } from "@gorth-com/primitive/custom/button";
import { Checkbox } from "@gorth-com/primitive/default/checkbox";
import { StatusInput as Input } from "@gorth-com/primitive/custom/input-status";
import {
  Field,
  FieldGroup,
  FieldLabel,
} from "@gorth-com/primitive/default/field";

export function LoginForm({ addAccount = false }: { addAccount?: boolean }) {
  const [submitError, setSubmitError] = useState<string | null>(null);
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirect = searchParams.get("return_to") ?? defaultAuthRedirect;
  const oauthQueryString = searchParams.toString();
  const { account } = useAuth();
  const { pending, start, fail } = useProgress();
  const navigationStarted = useRef(false);

  const getAuthenticationDestination = useCallback(() => {
    const oauthQuery = new URLSearchParams(oauthQueryString);

    if (hasOAuthQuery(oauthQuery)) {
      if (addAccount) return `/auth/select-account?${oauthQueryString}`;
      return buildOAuthAuthorizePath(oauthQuery);
    }

    if (isExternalRedirect(redirect)) {
      return buildLegacyDisabledPath();
    }

    return resolveInternalPath(redirect, defaultAuthRedirect);
  }, [addAccount, oauthQueryString, redirect]);

  const continueAfterAuthentication = useCallback(
    (replace: boolean) => {
      if (navigationStarted.current) return;
      navigationStarted.current = true;
      start();

      const destination = getAuthenticationDestination();
      if (replace) window.location.replace(destination);
      else window.location.assign(destination);
    },
    [start, getAuthenticationDestination],
  );

  useEffect(() => {
    if (!account || addAccount) return;
    continueAfterAuthentication(true);
  }, [account, addAccount, continueAfterAuthentication]);

  const form = useForm({
    defaultValues: { identifier: "", password: "", rememberMe: true },
    validators: { onSubmit: signInSchema, onChange: signInSchema },
    onSubmit: async ({ value }) => {
      if (!start()) return;
      setSubmitError(null);
      try {
        const result = await signInWithIdentifier(
          value,
          getAuthenticationDestination(),
          addAccount,
        );
        if (result.error) {
          if (
            result.error.code === "EMAIL_NOT_VERIFIED" ||
            result.error.message === "Email not verified"
          ) {
            if (!value.identifier.includes("@")) {
              setSubmitError(
                "Email not verified. Sign in with your email address to continue verification.",
              );
              fail("Sign in with your email address to continue verification.");
              return;
            }
            setPendingVerification({
              email: value.identifier,
              type: "email-verification",
              source: "sign-in",
              redirect,
              oauthQuery: oauthQueryString,
            });
            router.replace("/auth/verify");
            return;
          }

          setSubmitError(result.error.message ?? "Login failed");
          fail("Sign in failed. Please check your details and try again.");
          return;
        }
        continueAfterAuthentication(false);
      } catch (cause) {
        fail("Sign in is unavailable. Please try again.");
        setSubmitError(
          cause instanceof Error ? cause.message : "An error occurred",
        );
      }
    },
  });

  return (
    <form
      className="grid"
      onSubmit={(event) => {
        event.preventDefault();
        event.stopPropagation();
        void form.handleSubmit();
      }}
    >
      <FieldGroup className="grid gap-4">
        <form.Field name="identifier">
          {(field) => (
            <Field
              data-invalid={
                field.state.meta.isBlurred && !field.state.meta.isValid
              }
            >
              <FieldLabel htmlFor={field.name} className="flex items-start gap-1.5">
                Email or username
                <Asterisk
                  aria-hidden="true"
                  className="size-2.5 text-destructive mt-0.5"
                />
              </FieldLabel>
              <Input
                aria-required="true"
                errors={field.state.meta.errors}
                checked={
                  field.state.meta.isBlurred && Boolean(field.state.value)
                }
                checking={field.state.meta.isValidating}
                onClear={() => field.handleChange("")}
                id={field.name}
                name={field.name}
                type="text"
                autoComplete="username"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                placeholder="name@example.com or username"
                value={field.state.value}
                onBlur={field.handleBlur}
                onChange={(event) => field.handleChange(event.target.value)}
              />
            </Field>
          )}
        </form.Field>
        <form.Field name="password">
          {(field) => (
            <Field
              data-invalid={
                field.state.meta.isBlurred && !field.state.meta.isValid
              }
            >
              <div className="flex items-center justify-between gap-2">
                <FieldLabel htmlFor={field.name} className="flex items-start gap-1.5">
                  Password
                  <Asterisk
                    aria-hidden="true"
                    className="size-2.5 text-destructive mt-0.5"
                  />
                </FieldLabel>
                <Link
                  href="/auth/forgot-password"
                  className="text-center text-sm leading-none text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
                >
                  Forgot password?
                </Link>
              </div>
              <PasswordInput
                aria-required="true"
                errors={field.state.meta.errors}
                checked={
                  field.state.meta.isBlurred && Boolean(field.state.value)
                }
                checking={field.state.meta.isValidating}
                onClear={() => field.handleChange("")}
                id={field.name}
                name={field.name}
                autoComplete="current-password"
                placeholder="Enter your password"
                value={field.state.value}
                onBlur={field.handleBlur}
                onChange={(event) => field.handleChange(event.target.value)}
              />
            </Field>
          )}
        </form.Field>
        <form.Field name="rememberMe">
          {(field) => (
            <Field orientation="horizontal">
              <Checkbox
                id={field.name}
                checked={field.state.value}
                onCheckedChange={(checked) =>
                  field.handleChange(Boolean(checked))
                }
              />
              <FieldLabel htmlFor={field.name}>Remember me</FieldLabel>
            </Field>
          )}
        </form.Field>
        {submitError && (
          <p className="text-sm text-destructive">{submitError}</p>
        )}
        <form.Subscribe
          selector={(state) =>
            [
              signInSchema.safeParse(state.values).success,
              state.isSubmitting,
            ] as const
          }
        >
          {([isValid, isSubmitting]) => (
            <Button
              className="w-full"
              type="submit"
              disabled={!isValid || isSubmitting || pending}
              aria-busy={isSubmitting || pending}
            >
              {isSubmitting ? <Loader2 className="animate-spin" /> : <LogIn />}
              {isSubmitting ? "Signing in..." : "Sign in"}
            </Button>
          )}
        </form.Subscribe>
        <SocialForm addAccount={addAccount} />
      </FieldGroup>
    </form>
  );
}
