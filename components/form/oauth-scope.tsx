"use client";

import { useId } from "react";
import { useForm } from "@gorth-com/primitive/cores/tanstack/form";
import { Button } from "@gorth-com/primitive/custom/button";
import { DialogClose, DialogFooter } from "@gorth-com/primitive/default/dialog";
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@gorth-com/primitive/default/field";
import { Input } from "@gorth-com/primitive/default/input";
import { oauthScopeFormSchema } from "@/schemas/oauth-registry";

export function AddOAuthScopeForm({
  scopes,
  disabled,
  onAdd,
}: {
  scopes: string[];
  disabled: boolean;
  onAdd: (scope: string) => void;
}) {
  const id = useId();
  const form = useForm({
    defaultValues: { name: "" },
    validators: { onSubmit: oauthScopeFormSchema(scopes) },
    onSubmit: ({ value }) => {
      if (!disabled) onAdd(value.name.trim());
    },
  });

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        void form.handleSubmit();
      }}
    >
      <FieldGroup className="grid gap-4">
        <form.Field name="name">
          {(field) => {
            const invalid =
              (field.state.meta.isBlurred || field.state.meta.errorMap.onSubmit !== undefined) && !field.state.meta.isValid;
            return (
              <Field data-invalid={invalid}>
                <FieldLabel htmlFor={id}>Scope</FieldLabel>
                <Input
                  id={id}
                  name={field.name}
                  value={field.state.value}
                  autoFocus
                  onBlur={field.handleBlur}
                  onChange={(event) => field.handleChange(event.target.value)}
                  maxLength={128}
                  placeholder="chat:read"
                  aria-invalid={invalid}
                />
                {invalid && <FieldError errors={field.state.meta.errors} />}
              </Field>
            );
          }}
        </form.Field>
      </FieldGroup>
      <DialogFooter>
        <DialogClose
          render={
            <Button variant="outline" type="button">
              Cancel
            </Button>
          }
        />
        <form.Subscribe
          selector={(state) => [state.values.name, state.isSubmitting] as const}
        >
          {([name, pending]) => (
            <Button
              type="submit"
              disabled={disabled || pending || !name.trim()}
            >
              Add scope
            </Button>
          )}
        </form.Subscribe>
      </DialogFooter>
    </form>
  );
}
