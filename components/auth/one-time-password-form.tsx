"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "@gorth-com/primitive/cores/tanstack/form";
import {
  Asterisk,
  Loader2,
  RotateCcw,
  ShieldCheck,
} from "@gorth-com/primitive/cores/lucide";

import { authClient } from "@/lib/auth/client";
import {
  clearPendingVerification,
  continueOAuthRegistration,
  getPendingVerification,
  setPendingVerificationOtp,
} from "@/lib/auth/client/flow";
import { resolveInternalPath } from "@gorth-com/structure/utils/formatter";
import {
  formatCountdown,
  getErrorCode,
  getFormErrorMessage,
} from "@/utils/formatter";
import { defaultAuthRedirect } from "@/utils/constant";
import {
  buildLegacyDisabledPath,
  buildOAuthAuthorizePath,
  hasOAuthQuery,
  isExternalRedirect,
} from "@/utils/oauth";
import { oneTimePasswordSchema } from "@/schemas/auth";
import { Button } from "@gorth-com/primitive/custom/button";
import {
  Field,
  FieldGroup,
  FieldLabel,
} from "@gorth-com/primitive/default/field";
import { InputOTP } from "@gorth-com/primitive/custom/input-otp";
import { useProgress } from "@gorth-com/primitive/hooks/use-progress";

const resendDelay = 120;
const maximumAttempts = 3;

export function OtpForm() {
  const router = useRouter();
  const { pending: submitting, start, finish, fail } = useProgress();
  const pending = useMemo(() => getPendingVerification(), []);
  const [secondsRemaining, setSecondsRemaining] = useState(resendDelay);
  const [attempts, setAttempts] = useState(0);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isResending, setIsResending] = useState(false);

  const isLocked = attempts >= maximumAttempts;
  const isExpired = secondsRemaining === 0;

  useEffect(() => {
    if (!pending) {
      router.replace("/auth/sign-in");
      return;
    }

    const timer = window.setInterval(() => {
      setSecondsRemaining((current) => Math.max(0, current - 1));
    }, 1000);

    return () => window.clearInterval(timer);
  }, [pending, router]);

  const completeEmailVerification = async (otp: string) => {
    if (!pending) return;

    const result = await authClient.emailOtp.verifyEmail({
      email: pending.email,
      otp,
    });

    if (result.error) throw result.error;

    const oauthQuery = new URLSearchParams(pending.oauthQuery);
    const { redirect } = pending;

    clearPendingVerification();

    if (hasOAuthQuery(oauthQuery)) {
      if (pending.source === "sign-up") {
        try {
          await continueOAuthRegistration(pending.oauthQuery);
        } catch {
          router.replace(
            "/auth/error?error=oauth_registration_continuation_failed",
          );
        }
      } else {
        window.location.assign(buildOAuthAuthorizePath(oauthQuery));
      }
      return;
    }

    if (isExternalRedirect(redirect)) {
      window.location.assign(buildLegacyDisabledPath());
      return;
    }

    router.replace(resolveInternalPath(redirect, defaultAuthRedirect));
    router.refresh();
  };

  const completePasswordResetVerification = async (otp: string) => {
    if (!pending) return;

    const result = await authClient.emailOtp.checkVerificationOtp({
      email: pending.email,
      type: "forget-password",
      otp,
    });

    if (result.error) throw result.error;

    setPendingVerificationOtp(otp);
    router.replace("/auth/reset-password");
  };

  const form = useForm({
    defaultValues: { otp: "" },
    validators: {
      onSubmit: oneTimePasswordSchema,
      onChange: oneTimePasswordSchema,
    },
    onSubmit: async ({ value }) => {
      if (!pending || isLocked) return;
      if (!start()) return;

      setSubmitError(null);

      try {
        if (pending.type === "email-verification") {
          await completeEmailVerification(value.otp);
        } else {
          await completePasswordResetVerification(value.otp);
        }
      } catch (cause) {
        fail("Could not verify the code. Please try again.");
        const errorCode = getErrorCode(cause);

        if (errorCode === "OTP_EXPIRED") {
          setSecondsRemaining(0);
          setSubmitError(
            "This verification code has expired. Request a new code to continue.",
          );
          return;
        }

        if (errorCode === "TOO_MANY_ATTEMPTS") {
          setAttempts(maximumAttempts);
          setSubmitError(
            "Too many incorrect attempts. Request a new code to continue.",
          );
          return;
        }

        if (errorCode !== "INVALID_OTP") {
          setSubmitError(
            getFormErrorMessage(cause) ?? "Could not verify the code.",
          );
          return;
        }

        const nextAttempts = attempts + 1;
        setAttempts(nextAttempts);
        form.setFieldValue("otp", "");
        setSubmitError(
          nextAttempts >= maximumAttempts
            ? "Too many incorrect attempts. Request a new code to continue."
            : (getFormErrorMessage(cause) ??
                `Invalid code. ${maximumAttempts - nextAttempts} attempts remaining.`),
        );
      }
    },
  });

  const resend = async () => {
    if (!pending || secondsRemaining > 0 || isResending) return;
    if (!start()) return;

    setIsResending(true);
    setSubmitError(null);

    try {
      const result =
        pending.type === "email-verification"
          ? await authClient.emailOtp.sendVerificationOtp({
              email: pending.email,
              type: "email-verification",
            })
          : await authClient.emailOtp.requestPasswordReset({
              email: pending.email,
            });

      if (result.error) throw result.error;

      setAttempts(0);
      setSecondsRemaining(resendDelay);
      form.reset();
    } catch (cause) {
      fail("Could not resend the code. Please try again.");
      setSubmitError(
        getFormErrorMessage(cause) ?? "Could not resend the code.",
      );
    } finally {
      finish();
      setIsResending(false);
    }
  };

  if (!pending) return null;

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
        <form.Field name="otp">
          {(field) => (
            <Field
              data-invalid={
                (field.state.meta.isBlurred || field.state.meta.errorMap.onSubmit !== undefined) && !field.state.meta.isValid
              }
            >
              <FieldLabel htmlFor={field.name} className="flex items-start gap-1.5">
                Verification code
                <Asterisk
                  aria-hidden="true"
                  className="size-2.5 text-destructive mt-0.5"
                />
              </FieldLabel>
              <InputOTP
                aria-required="true"
                id={field.name}
                name={field.name}
                maxLength={6}
                inputMode="numeric"
                pattern="[0-9]*"
                autoComplete="one-time-code"
                disabled={isLocked || isExpired || submitting}
                value={field.state.value}
                onBlur={field.handleBlur}
                onChange={(value) =>
                  field.handleChange(value.replace(/\D/g, "").slice(0, 6))
                }
                containerClassName="justify-center"
                errors={field.state.meta.errors}
                checked={
                  field.state.meta.isBlurred && Boolean(field.state.value)
                }
                checking={field.state.meta.isValidating}
                onClear={() => field.handleChange("")}
              />
            </Field>
          )}
        </form.Field>

        <p className="text-muted-foreground text-center text-sm">
          We sent a six-digit code to {pending.email}.
        </p>

        {submitError ? (
          <p className="text-destructive text-center text-sm">{submitError}</p>
        ) : null}

        <form.Subscribe
          selector={(state) =>
            [
              oneTimePasswordSchema.safeParse(state.values).success,
              state.isSubmitting,
            ] as const
          }
        >
          {([isValid, isSubmitting]) => (
            <Button
              className="w-full"
              type="submit"
              disabled={
                !isValid || isSubmitting || isLocked || isExpired || submitting
              }
              aria-busy={isSubmitting || submitting}
            >
              {isSubmitting ? (
                <Loader2 className="animate-spin" />
              ) : (
                <ShieldCheck />
              )}
              {isSubmitting ? "Verifying..." : "Verify code"}
            </Button>
          )}
        </form.Subscribe>

        <Button
          type="button"
          variant="outline"
          className="w-full"
          disabled={secondsRemaining > 0 || isResending || submitting}
          aria-busy={isResending}
          onClick={() => void resend()}
        >
          {isResending ? <Loader2 className="animate-spin" /> : <RotateCcw />}
          {isResending
            ? "Sending..."
            : secondsRemaining > 0
              ? `Resend in ${formatCountdown(secondsRemaining)}`
              : "Resend code"}
        </Button>

        <p className="text-muted-foreground text-center text-xs">
          {Math.max(0, maximumAttempts - attempts)} attempts remaining
        </p>
      </FieldGroup>
    </form>
  );
}
