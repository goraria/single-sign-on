"use client";

import { useId } from "react";
import { useForm } from "@gorth-com/primitive/cores/tanstack/form";
import { Button } from "@gorth-com/primitive/custom/button";
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@gorth-com/primitive/default/field";
import { Input } from "@gorth-com/primitive/default/input";
import { oauthConsentFilterFormSchema } from "@/schemas/oauth-consent-filter-form";

export function OAuthConsentFilterForm({
  onApply,
  onReset,
}: {
  onApply: (value: { userId: string; clientId: string }) => void;
  onReset: () => void;
}) {
  const id = useId();
  const form = useForm({
    defaultValues: { userId: "", clientId: "" },
    validators: { onSubmit: oauthConsentFilterFormSchema },
    onSubmit: ({ value }) => onApply(value),
  });

  return (
    <form
      className="w-md max-w-full flex-none md:w-md lg:w-lg xl:w-xl"
      onSubmit={(event) => {
        event.preventDefault();
        void form.handleSubmit();
      }}
    >
      <FieldGroup>
        <div className="flex flex-wrap items-end gap-2">
          {(
            [
              ["userId", "User ID"],
              ["clientId", "Client ID"],
            ] as const
          ).map(([name, label]) => (
            <form.Field key={name} name={name}>
              {(field) => {
                const invalid =
                  field.state.meta.isTouched && !field.state.meta.isValid;
                return (
                  <Field className="flex-1 shrink-0" data-invalid={invalid}>
                    {/* <FieldLabel htmlFor={id + name}>{label}</FieldLabel> */}
                    <Input
                      id={id + name}
                      name={field.name}
                      value={field.state.value}
                      placeholder={label}
                      onBlur={field.handleBlur}
                      onChange={(event) =>
                        field.handleChange(event.target.value)
                      }
                      aria-invalid={invalid}
                    />
                    {invalid && <FieldError errors={field.state.meta.errors} />}
                  </Field>
                );
              }}
            </form.Field>
          ))}
          <div className="flex flex-wrap gap-2">
            <Button type="submit">Apply filters</Button>
            <Button
              type="button"
              variant="secondary"
              onClick={() => {
                form.reset();
                onReset();
              }}
            >
              Reset
            </Button>
          </div>
        </div>
      </FieldGroup>
    </form>
  );
}
