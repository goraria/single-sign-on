"use client";

import { useForm } from "@gorth-com/primitive/cores/tanstack/form";
import { Asterisk, KeyRound } from "@gorth-com/primitive/cores/lucide";
import { Button } from "@gorth-com/primitive/custom/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@gorth-com/primitive/default/card";
import {
  Field,
  FieldGroup,
  FieldLabel,
} from "@gorth-com/primitive/default/field";
import { toast } from "@gorth-com/primitive/custom/toast";
import { Spinner } from "@gorth-com/primitive/pattern/spinner";

import { PasswordInput } from "@gorth-com/primitive/custom/input-password";
import { authClient } from "@/lib/auth/client";
import { accountPasswordSchema } from "@/schemas/auth";

export function ChangePasswordForm() {
  const form = useForm({
    defaultValues: {
      currentPassword: "",
      newPassword: "",
      confirmPassword: "",
    },
    validators: {
      onSubmit: accountPasswordSchema,
      onChange: accountPasswordSchema,
    },
    onSubmit: async ({ value }) => {
      try {
        const result = await authClient.changePassword({
          currentPassword: value.currentPassword,
          newPassword: value.newPassword,
          revokeOtherSessions: true,
        });

        if (result.error) {
          toast.add({
            type: "error",
            description: result.error.message ?? "Unable to change password.",
            priority: "high",
          });
          return;
        }

        form.reset();
        toast.add({
          type: "success",
          description: "Your password has been changed.",
        });
      } catch (cause) {
        toast.add({
          type: "error",
          description:
            cause instanceof Error
              ? cause.message
              : "Unable to change password.",
          priority: "high",
        });
      }
    },
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle>Change password</CardTitle>
        <CardDescription>
          Use a strong password that you do not reuse elsewhere.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form
          className="flex flex-col gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            event.stopPropagation();
            void form.handleSubmit();
          }}
        >
          <FieldGroup className="grid gap-4">
            <form.Field name="currentPassword">
              {(field) => (
                <Field
                  data-invalid={
                    (field.state.meta.isBlurred || field.state.meta.errorMap.onSubmit !== undefined) && !field.state.meta.isValid
                  }
                >
                  <FieldLabel htmlFor={field.name} className="flex items-start gap-1.5">
                    Current password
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
                    autoComplete="current-password"
                    id={field.name}
                    name={field.name}
                    placeholder="Enter your current password"
                    value={field.state.value}
                    onBlur={field.handleBlur}
                    onChange={(event) => field.handleChange(event.target.value)}
                  />
                </Field>
              )}
            </form.Field>

            <form.Field name="newPassword">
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
                    autoComplete="new-password"
                    id={field.name}
                    name={field.name}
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
                    autoComplete="new-password"
                    id={field.name}
                    name={field.name}
                    placeholder="Enter your new password again"
                    value={field.state.value}
                    onBlur={field.handleBlur}
                    onChange={(event) => field.handleChange(event.target.value)}
                  />
                </Field>
              )}
            </form.Field>

            <div className="flex flex-wrap gap-2">
              <form.Subscribe
                selector={(state) =>
                  [
                    state.isDirty,
                    state.isSubmitting,
                    accountPasswordSchema.safeParse(state.values).success,
                  ] as const
                }
              >
                {([isDirty, isSubmitting, isValid]) => (
                  <Button
                    disabled={!isDirty || isSubmitting || !isValid}
                    type="submit"
                  >
                    {isSubmitting ? (
                      <Spinner variant="infinite" size={16} />
                    ) : (
                      <KeyRound className="size-4" />
                    )}
                    {isSubmitting ? "Saving..." : "Save changes"}
                  </Button>
                )}
              </form.Subscribe>
              <Button
                onClick={() => form.reset()}
                type="button"
                variant="secondary"
              >
                Reset
              </Button>
            </div>
          </FieldGroup>
        </form>
      </CardContent>
    </Card>
  );
}
