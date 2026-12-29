"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "@gorth-com/primitive/cores/tanstack/form";
import { Asterisk, Loader2, UserPlus } from "@gorth-com/primitive/cores/lucide";

import { PasswordInput } from "@gorth-com/primitive/custom/input-password";
import { SocialForm } from "@/components/auth/social-form";
import { useAuth } from "@/hooks/use-auth";
import { useProgress } from "@gorth-com/primitive/hooks/use-progress";
import { authClient } from "@/lib/auth/client";
import {
  continueOAuthRegistration,
  getUsernameAvailabilityError,
  setPendingVerification,
} from "@/lib/auth/client/flow";
import { resolveInternalPath } from "@gorth-com/structure/utils/formatter";
import {
  isOAuthRegistrationSession,
  sanitizeUsernameInput,
} from "@/utils/formatter";
import { defaultAuthRedirect } from "@/utils/constant";
import { signUpSchema } from "@/schemas/auth";
import {
  buildLegacyDisabledPath,
  hasOAuthQuery,
  isExternalRedirect,
} from "@/utils/oauth";
import { Button } from "@gorth-com/primitive/custom/button";
import { StatusInput as Input } from "@gorth-com/primitive/custom/input-status";
import {
  Field,
  FieldGroup,
  FieldLabel,
} from "@gorth-com/primitive/default/field";

export function SignUpForm() {
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [usernameCheck, setUsernameCheck] = useState<{
    value: string;
    error: string | undefined;
  } | null>(null);
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirect = searchParams.get("return_to") ?? defaultAuthRedirect;
  const oauthQueryString = searchParams.toString();
  const oauthQuery = new URLSearchParams(oauthQueryString);
  const isOAuthFlow = hasOAuthQuery(oauthQuery);
  const { account, sessionCreatedAt } = useAuth();
  const { pending, start, fail } = useProgress();
  const canResume = isOAuthRegistrationSession(
    sessionCreatedAt ?? undefined,
    oauthQuery.get("ba_iat"),
  );
  const continueInFlight = useRef(false);

  const continueOAuth = useCallback(async () => {
    if (!isOAuthFlow || continueInFlight.current) return;
    continueInFlight.current = true;
    start();
    try {
      await continueOAuthRegistration(oauthQueryString);
    } catch (cause) {
      continueInFlight.current = false;
      fail("Unable to continue sign up. Please try again.");
      throw cause;
    }
  }, [start, fail, isOAuthFlow, oauthQueryString]);

  useEffect(() => {
    if (!account) return;
    if (isOAuthFlow) {
      if (canResume)
        void continueOAuth().catch((cause) =>
          setSubmitError(
            cause instanceof Error
              ? cause.message
              : "Unable to continue OAuth sign up",
          ),
        );
      return;
    }
    if (isExternalRedirect(redirect))
      window.location.replace(buildLegacyDisabledPath());
    else router.replace(resolveInternalPath(redirect, defaultAuthRedirect));
  }, [account, canResume, continueOAuth, isOAuthFlow, redirect, router]);

  const form = useForm({
    defaultValues: {
      firstName: "",
      lastName: "",
      username: "",
      email: "",
      password: "",
      confirmPassword: "",
    },
    validators: { onSubmit: signUpSchema, onChange: signUpSchema },
    onSubmit: async ({ value }) => {
      if (!start()) return;
      setSubmitError(null);
      try {
        const result = await authClient.signUp.email({
          name: `${value.firstName.trim()} ${value.lastName.trim()}`,
          firstName: value.firstName.trim(),
          lastName: value.lastName.trim(),
          username: value.username.trim(),
          email: value.email.trim(),
          password: value.password,
          ...(isOAuthFlow
            ? {}
            : {
                callbackURL: isExternalRedirect(redirect)
                  ? buildLegacyDisabledPath()
                  : resolveInternalPath(redirect, defaultAuthRedirect),
              }),
        } as Parameters<typeof authClient.signUp.email>[0] & {
          firstName: string;
          lastName: string;
          username: string;
        });
        if (result.error) {
          setSubmitError(result.error.message ?? "Sign up failed");
          fail("Sign up failed. Please check your details and try again.");
          return;
        }

        setPendingVerification({
          email: value.email,
          type: "email-verification",
          source: "sign-up",
          redirect,
          oauthQuery: isOAuthFlow ? oauthQueryString : "",
        });
        router.replace("/auth/verify");
      } catch (cause) {
        fail("Sign up is unavailable. Please try again.");
        setSubmitError(
          cause instanceof Error ? cause.message : "An error occurred",
        );
      }
    },
  });

  return (
    <form
      className="grid gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        event.stopPropagation();
        void form.handleSubmit();
      }}
    >
      <FieldGroup className="grid gap-4">
        <div className="grid grid-cols-2 gap-4">
          <form.Field name="firstName">
            {(field) => (
              <Field
                data-invalid={
                  (field.state.meta.isBlurred || field.state.meta.errorMap.onSubmit !== undefined) && !field.state.meta.isValid
                }
              >
                <FieldLabel
                  htmlFor={field.name}
                  className="flex items-start gap-1.5"
                >
                  First name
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
                  autoComplete="given-name"
                  placeholder="Alex"
                  value={field.state.value}
                  onBlur={field.handleBlur}
                  onChange={(event) => field.handleChange(event.target.value)}
                />
              </Field>
            )}
          </form.Field>
          <form.Field name="lastName">
            {(field) => (
              <Field
                data-invalid={
                  (field.state.meta.isBlurred || field.state.meta.errorMap.onSubmit !== undefined) && !field.state.meta.isValid
                }
              >
                <FieldLabel htmlFor={field.name} className="flex items-start gap-1.5">
                  Last name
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
                  autoComplete="family-name"
                  placeholder="Morgan"
                  value={field.state.value}
                  onBlur={field.handleBlur}
                  onChange={(event) => field.handleChange(event.target.value)}
                />
              </Field>
            )}
          </form.Field>
        </div>
        <form.Field
          name="username"
          asyncDebounceMs={500}
          validators={{
            onChangeAsync: async ({ value, signal }) => {
              const error = await getUsernameAvailabilityError(value, signal);
              if (!signal.aborted) {
                setUsernameCheck({ value, error });
              }
              return error;
            },
          }}
        >
          {(field) => (
            <Field
              data-invalid={
                (field.state.meta.isBlurred || field.state.meta.errorMap.onSubmit !== undefined) && !field.state.meta.isValid
              }
            >
              <FieldLabel htmlFor={field.name} className="flex items-start gap-1.5">
                Username
                <Asterisk
                  aria-hidden="true"
                  className="size-2.5 text-destructive mt-0.5"
                />
              </FieldLabel>
              <Input
                aria-required="true"
                errors={
                  usernameCheck?.value === field.state.value
                    ? [usernameCheck.error]
                    : []
                }
                checked={usernameCheck?.value === field.state.value}
                checking={field.state.meta.isValidating}
                onClear={() => {
                  setUsernameCheck(null);
                  field.handleChange("");
                }}
                autoCapitalize="none"
                autoCorrect="off"
                id={field.name}
                name={field.name}
                autoComplete="username"
                inputMode="text"
                maxLength={32}
                minLength={5}
                pattern="[a-z0-9._]+"
                placeholder="alex.morgan"
                spellCheck={false}
                value={field.state.value}
                onBlur={field.handleBlur}
                onChange={(event) => {
                  setUsernameCheck(null);
                  field.handleChange(sanitizeUsernameInput(event.target.value));
                }}
              />
            </Field>
          )}
        </form.Field>
        <form.Field name="email">
          {(field) => (
            <Field
              data-invalid={
                (field.state.meta.isBlurred || field.state.meta.errorMap.onSubmit !== undefined) && !field.state.meta.isValid
              }
            >
              <FieldLabel htmlFor={field.name} className="flex items-start gap-1.5">
                Email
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
                type="email"
                autoComplete="email"
                placeholder="name@example.com"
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
                (field.state.meta.isBlurred || field.state.meta.errorMap.onSubmit !== undefined) && !field.state.meta.isValid
              }
            >
              <FieldLabel htmlFor={field.name} className="flex items-start gap-1.5">
                Password
                <Asterisk
                  aria-hidden="true"
                  className="size-2.5 text-destructive mt-0.5"
                />
              </FieldLabel>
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
                autoComplete="new-password"
                placeholder="At least 8 characters"
                value={field.state.value}
                onBlur={field.handleBlur}
                onChange={(event) => field.handleChange(event.target.value)}
              />
            </Field>
          )}
        </form.Field>
        <form.Field name="confirmPassword">
          {(field) => (
            <Field
              data-invalid={
                (field.state.meta.isBlurred || field.state.meta.errorMap.onSubmit !== undefined) && !field.state.meta.isValid
              }
            >
              <FieldLabel htmlFor={field.name} className="flex items-start gap-1.5">
                Confirm Password
                <Asterisk
                  aria-hidden="true"
                  className="size-2.5 text-destructive mt-0.5"
                />
              </FieldLabel>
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
                autoComplete="new-password"
                placeholder="Enter your password again"
                value={field.state.value}
                onBlur={field.handleBlur}
                onChange={(event) => field.handleChange(event.target.value)}
              />
            </Field>
          )}
        </form.Field>
        {submitError && (
          <p className="text-destructive text-sm">{submitError}</p>
        )}
        <form.Subscribe
          selector={(state) =>
            [
              signUpSchema.safeParse(state.values).success && state.canSubmit,
              state.isSubmitting,
            ] as const
          }
        >
          {([isValid, isSubmitting]) => (
            <Button
              className="mt-1 w-full"
              type="submit"
              disabled={!isValid || isSubmitting || pending}
              aria-busy={isSubmitting || pending}
            >
              {isSubmitting ? (
                <Loader2 className="animate-spin" />
              ) : (
                <UserPlus />
              )}
              {isSubmitting ? "Creating account..." : "Create account"}
            </Button>
          )}
        </form.Subscribe>
        <SocialForm />
      </FieldGroup>
    </form>
  );
}
