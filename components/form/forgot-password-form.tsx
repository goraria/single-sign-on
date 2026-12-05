"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "@gorth-com/primitive/cores/tanstack/form";
import { Loader2, Send } from "@gorth-com/primitive/cores/lucide";

import { authClient } from "@/lib/auth/client";
import { setPendingVerification } from "@/lib/auth/client/flow";
import { forgotPasswordSchema } from "@/schemas/auth";
import { Button } from "@gorth-com/primitive/custom/button";
import { StatusInput as Input } from "@gorth-com/primitive/custom/input-status";
import {
  Field,
  FieldGroup,
  FieldLabel,
} from "@gorth-com/primitive/default/field";
import { useProgress } from "@/hooks/use-progress";

export function ForgotPasswordForm() {
  const [submitError, setSubmitError] = useState<string | null>(null);
  const router = useRouter();
  const { pending, start, fail } = useProgress();
  const form = useForm({
    defaultValues: { email: "" },
    validators: {
      onSubmit: forgotPasswordSchema,
      onChange: forgotPasswordSchema,
    },
    onSubmit: async ({ value }) => {
      if (!start()) return;
      setSubmitError(null);
      try {
        const email = value.email.trim();
        const result = await authClient.emailOtp.requestPasswordReset({
          email,
        });
        if (result.error) {
          setSubmitError(result.error.message ?? "Could not send reset code");
          fail("Could not send reset code. Please try again.");
          return;
        }

        setPendingVerification({
          email,
          type: "forget-password",
          source: "forgot-password",
          redirect: "/auth/reset-password",
          oauthQuery: "",
        });
        router.replace("/auth/verify");
      } catch (cause) {
        fail("Password reset is unavailable. Please try again.");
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
      <FieldGroup>
        <form.Field name="email">
          {(field) => (
            <Field
              data-invalid={
                field.state.meta.isTouched && !field.state.meta.isValid
              }
            >
              <FieldLabel htmlFor={field.name}>
                Email{" "}
                <span aria-hidden="true" className="text-destructive">
                  *
                </span>
              </FieldLabel>
              <Input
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
        {submitError && (
          <p className="text-destructive text-sm">{submitError}</p>
        )}
        <form.Subscribe
          selector={(state) =>
            [
              forgotPasswordSchema.safeParse(state.values).success,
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
              {isSubmitting ? <Loader2 className="animate-spin" /> : <Send />}
              {isSubmitting ? "Sending..." : "Send verification code"}
            </Button>
          )}
        </form.Subscribe>
      </FieldGroup>
    </form>
  );
}
