"use client";

import { useId } from "react";
import { useForm } from "@gorth-com/primitive/cores/tanstack/form";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@gorth-com/primitive/custom/select";
import {
  Field,
  FieldError,
  FieldLabel,
} from "@gorth-com/primitive/default/field";
import {
  useChangeOAuthBindingMutation,
  useOAuthBindingsQuery,
  useOAuthResourcesQuery,
} from "@/queries/admin";
import { commerceBindingFormSchema } from "@/schemas/oauth-binding-form";
import { isLoopbackUrl } from "@/utils/formatter";
import { commerceAccessOptions as accessOptions } from "@/utils/renderer";



export function CommerceAccess({
  id,
  environment,
}: {
  id: string;
  environment: "local" | "production";
}) {
  const resources = useOAuthResourcesQuery({
    page: 1,
    limit: 100,
    application: "commerce",
  });
  const links = useOAuthBindingsQuery(id);
  const candidates = resources.data?.items.filter(({ identifier }) => {
    if (!URL.canParse(identifier)) return false;
    const url = new URL(identifier);
    return (
      url.origin === identifier &&
      isLoopbackUrl(url) === (environment === "local")
    );
  });
  const resource =
    resources.data &&
    candidates?.length === 1 &&
    resources.data.total === resources.data.items.length
      ? candidates[0]
      : undefined;
  const linked =
    links.data?.some(
      (link) => link.resourceIdentifier === resource?.identifier,
    ) ?? false;
  const resourceId =
    resource && links.data && !links.error && !resources.error
      ? resource.id
      : undefined;

  return (
    <CommerceAccessField
      key={JSON.stringify([id, resourceId, linked])}
      clientId={id}
      resourceId={resourceId}
      linked={linked}
      disabled={Boolean(resource?.disabled && !linked)}
      loading={resources.isLoading || links.isLoading}
    />
  );
}

function CommerceAccessField({
  clientId,
  resourceId,
  linked,
  disabled,
  loading,
}: {
  clientId: string;
  resourceId?: string;
  linked: boolean;
  disabled: boolean;
  loading: boolean;
}) {
  const id = useId();
  const [change, result] = useChangeOAuthBindingMutation();
  const defaultValues: { access: "off" | "on" } = {
    access: linked ? "on" : "off",
  };
  const form = useForm({
    defaultValues,
    validators: { onSubmit: commerceBindingFormSchema },
    onSubmit: async ({ value, formApi }) => {
      if (!resourceId || disabled || linked === (value.access === "on")) return;

      try {
        await change({
          id: clientId,
          resourceId,
          linked: value.access === "on",
        }).unwrap();
      } catch {
        formApi.reset(defaultValues);
      }
    },
  });

  return (
    <form.Field name="access">
      {(field) => {
        const invalid = !field.state.meta.isValid;
        const unavailable = !resourceId || disabled || result.isLoading;
        return (
          <Field data-invalid={invalid} data-disabled={unavailable}>
            <FieldLabel htmlFor={id}>Commerce access</FieldLabel>
            <Select
              items={accessOptions}
              value={resourceId ? field.state.value : null}
              disabled={unavailable}
              onValueChange={(value) => {
                if (
                  unavailable ||
                  form.state.isSubmitting ||
                  value === null ||
                  value === field.state.value
                )
                  return;
                field.handleChange(value);
                // This control saves independently inside the OAuth client form.
                void form.handleSubmit();
              }}
            >
              <SelectTrigger
                id={id}
                className="w-full"
                onBlur={field.handleBlur}
                aria-invalid={invalid}
              >
                <SelectValue
                  placeholder={loading ? "Loading…" : "Unavailable"}
                />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  {accessOptions.map(({ value, label }) => (
                    <SelectItem key={value} value={value}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
            <FieldError errors={field.state.meta.errors} />
          </Field>
        );
      }}
    </form.Field>
  );
}
