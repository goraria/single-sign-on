"use client";

import { DatePickerInput } from "@/components/shared/date-picker"
import { useId, useState } from "react";
import Link from "next/link";
import { useForm } from "@gorth-com/primitive/cores/tanstack/form";
import { Button } from "@gorth-com/primitive/custom/button";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@gorth-com/primitive/default/field";
import { Input } from "@gorth-com/primitive/default/input";
import { NativeSelect } from "@gorth-com/primitive/default/native-select";
import { Textarea } from "@gorth-com/primitive/default/textarea";
import {
  accountPreviewFormSchema,
  profilePreviewFormSchema,
} from "@/schemas/settings-preview";
import { profilePreviewFields as fields } from "@/utils/renderer";


function SavedNotice() {
  return (
    <p role="status" className="text-sm text-muted-foreground">
      Preview updated. Changes are not saved to your account.
    </p>
  );
}

export function ProfilePreviewForm() {
  const id = useId();
  const [saved, setSaved] = useState(false);
  const form = useForm({
    defaultValues: {
      username: "japtor",
      email: "m@example.com",
      bio: "I own a computer.",
      urls: ["https://shadcn.com", "http://twitter.com/shadcn"],
    },
    validators: { onSubmit: profilePreviewFormSchema },
    onSubmit: () => setSaved(true),
  });

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        void form.handleSubmit();
      }}
    >
      <FieldGroup className="grid gap-4">
        <form.Field name="username">
          {(field) => {
            const invalid =
              (field.state.meta.isBlurred || field.state.meta.errorMap.onSubmit !== undefined) && !field.state.meta.isValid;
            return (
              <Field data-invalid={invalid}>
                <FieldLabel htmlFor={id + "-username"}>Username</FieldLabel>
                <Input
                  id={id + "-username"}
                  name={field.name}
                  value={field.state.value}
                  aria-invalid={invalid}
                  onBlur={field.handleBlur}
                  onChange={(event) => field.handleChange(event.target.value)}
                />
                <FieldDescription>
                  This is your public display name.
                </FieldDescription>
                {invalid && <FieldError errors={field.state.meta.errors} />}
              </Field>
            );
          }}
        </form.Field>
        <form.Field name="email">
          {(field) => (
            <Field>
              <FieldLabel htmlFor={id + "-email"}>Email</FieldLabel>
              <NativeSelect
                id={id + "-email"}
                name={field.name}
                value={field.state.value}
                onBlur={field.handleBlur}
                onChange={(event) => field.handleChange(event.target.value)}
              >
                {["m@example.com", "m@google.com", "m@support.com"].map(
                  (email) => (
                    <option key={email}>{email}</option>
                  ),
                )}
              </NativeSelect>
              <FieldDescription>
                Manage verified email addresses in your{" "}
                <Link href="/settings/account" className="underline">
                  email settings
                </Link>
                .
              </FieldDescription>
            </Field>
          )}
        </form.Field>
        <form.Field name="bio">
          {(field) => (
            <Field>
              <FieldLabel htmlFor={id + "-bio"}>Bio</FieldLabel>
              <Textarea
                id={id + "-bio"}
                name={field.name}
                value={field.state.value}
                onBlur={field.handleBlur}
                onChange={(event) => field.handleChange(event.target.value)}
                placeholder="Tell us a little bit about yourself"
              />
              <FieldDescription>
                You can @mention users and organizations.
              </FieldDescription>
            </Field>
          )}
        </form.Field>
        <form.Field name="urls" mode="array">
          {(urls) => (
            <FieldGroup className="grid gap-4">
              <FieldDescription>
                Add links to your website, blog, or social media profiles.
              </FieldDescription>
              {urls.state.value.map((_, index) => (
                <form.Field key={index} name={`urls[${index}]`}>
                  {(field) => {
                    const fieldId = id + "-url-" + index;
                    const invalid =
                      (field.state.meta.isBlurred || field.state.meta.errorMap.onSubmit !== undefined) && !field.state.meta.isValid;
                    return (
                      <Field data-invalid={invalid}>
                        <FieldLabel htmlFor={fieldId}>
                          URL {index + 1}
                        </FieldLabel>
                        <Input
                          id={fieldId}
                          name={field.name}
                          type="url"
                          value={field.state.value}
                          aria-invalid={invalid}
                          onBlur={field.handleBlur}
                          onChange={(event) =>
                            field.handleChange(event.target.value)
                          }
                        />
                        {invalid && (
                          <FieldError errors={field.state.meta.errors} />
                        )}
                      </Field>
                    );
                  }}
                </form.Field>
              ))}
              <Button
                className="self-start"
                type="button"
                variant="outline"
                onClick={() => urls.pushValue("")}
              >
                Add URL
              </Button>
            </FieldGroup>
          )}
        </form.Field>
        {saved && <SavedNotice />}
        <Button className="self-start" type="submit">
          Update profile
        </Button>
      </FieldGroup>
    </form>
  );
}

export function AccountPreviewForm() {
  const id = useId();
  const [saved, setSaved] = useState(false);
  const form = useForm({
    defaultValues: { name: "Japtor", birthDate: "", language: "" },
    validators: { onSubmit: accountPreviewFormSchema },
    onSubmit: () => setSaved(true),
  });
  const languages = [
    "English",
    "French",
    "German",
    "Spanish",
    "Portuguese",
    "Russian",
    "Japanese",
    "Korean",
    "Chinese",
  ];

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        void form.handleSubmit();
      }}
    >
      <FieldGroup className="grid gap-4">
        {fields.map(({ name, label, type, description }) => (
          <form.Field key={name} name={name}>
            {(field) => {
              const invalid =
                (field.state.meta.isBlurred || field.state.meta.errorMap.onSubmit !== undefined) && !field.state.meta.isValid;
              return (
                <Field data-invalid={invalid}>
                  <FieldLabel htmlFor={id + name}>{label}</FieldLabel>
                  {type === "date" ? (
                    <DatePickerInput
                      id={id + name}
                      name={field.name}
                      value={field.state.value}
                      aria-invalid={invalid}
                      onBlur={field.handleBlur}
                      onValueChange={field.handleChange}
                    />
                  ) : (
                    <Input
                      id={id + name}
                      name={field.name}
                      type={type}
                      value={field.state.value}
                      aria-invalid={invalid}
                      onBlur={field.handleBlur}
                      onChange={(event) => field.handleChange(event.target.value)}
                    />
                  )}
                  <FieldDescription>{description}</FieldDescription>
                  {invalid && <FieldError errors={field.state.meta.errors} />}
                </Field>
              );
            }}
          </form.Field>
        ))}
        <form.Field name="language">
          {(field) => (
            <Field>
              <FieldLabel htmlFor={id + "-language"}>Language</FieldLabel>
              <NativeSelect
                id={id + "-language"}
                name={field.name}
                value={field.state.value}
                onBlur={field.handleBlur}
                onChange={(event) => field.handleChange(event.target.value)}
              >
                <option value="">Select language</option>
                {languages.map((language) => (
                  <option key={language}>{language}</option>
                ))}
              </NativeSelect>
              <FieldDescription>
                The language used in the dashboard.
              </FieldDescription>
            </Field>
          )}
        </form.Field>
        {saved && <SavedNotice />}
        <Button className="self-start" type="submit">
          Update account
        </Button>
      </FieldGroup>
    </form>
  );
}
