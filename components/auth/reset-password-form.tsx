"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "@gorth-com/primitive/cores/tanstack/form";
import { Asterisk, KeyRound, Loader2 } from "@gorth-com/primitive/cores/lucide";

import { PasswordInput } from "@gorth-com/primitive/custom/input-password";
import { authClient } from "@/lib/auth/client";
import {
  clearPendingVerification,
  getPendingVerification,
} from "@/lib/auth/client/flow";
import { getFormErrorMessage } from "@/utils/formatter";
import { resetPasswordSchema } from "@/schemas/auth";
import { Button } from "@gorth-com/primitive/custom/button";
import {
  Field,
  FieldGroup,
  FieldLabel,
} from "@gorth-com/primitive/default/field";
import { useProgress } from "@gorth-com/primitive/hooks/use-progress";

export function ResetPasswordForm() {
  const [submitError, setSubmitError] = useState<string | null>(null);
  const router = useRouter();
  const { pending: submitting, start, fail } = useProgress();
  const pending = useMemo(() => getPendingVerification(), []);

  const canReset = Boolean(
    pending?.type === "forget-password" && pending.verifiedOtp,
  );

  useEffect(() => {
    if (!canReset) router.replace("/auth/sign-in");
  }, [canReset, router]);

  const form = useForm({
    defaultValues: { password: "", confirmPassword: "" },
    validators: {
      onSubmit: resetPasswordSchema,
      onChange: resetPasswordSchema,
    },
    onSubmit: async ({ value }) => {
      if (!pending?.verifiedOtp || pending.type !== "forget-password") return;
      if (!start()) return;

      setSubmitError(null);

      try {
        const result = await authClient.emailOtp.resetPassword({
          email: pending.email,
          otp: pending.verifiedOtp,
          password: value.password,
        });

        if (result.error) {
          fail("Could not reset password. Please try again.");
          setSubmitError(
            getFormErrorMessage(result.error) ?? "Could not reset password",
          );
          return;
        }

        clearPendingVerification();
        router.replace("/auth/sign-in");
      } catch (cause) {
        fail("Password reset is unavailable. Please try again.");
        setSubmitError(getFormErrorMessage(cause) ?? "An error occurred");
      }
    },
  });

  if (!canReset) return null;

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
        <form.Field name="password">
          {(field) => (
            <Field
              data-invalid={
                (field.state.meta.isBlurred || field.state.meta.errorMap.onSubmit !== undefined) && !field.state.meta.isValid
              }
            >
              <FieldLabel htmlFor={field.name} className="flex items-start gap-1.5">
                New password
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
                Confirm new password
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

        {submitError ? (
          <p className="text-destructive text-sm">{submitError}</p>
        ) : null}

        <form.Subscribe
          selector={(state) =>
            [
              resetPasswordSchema.safeParse(state.values).success,
              state.isSubmitting,
            ] as const
          }
        >
          {([isValid, isSubmitting]) => (
            <Button
              type="submit"
              className="w-full"
              disabled={!isValid || isSubmitting || submitting}
              aria-busy={isSubmitting || submitting}
            >
              {isSubmitting ? (
                <Loader2 className="animate-spin" />
              ) : (
                <KeyRound />
              )}
              {isSubmitting ? "Saving..." : "Reset password"}
            </Button>
          )}
        </form.Subscribe>
      </FieldGroup>
    </form>
  );
}
