"use client";

import { useId } from "react";
import { useTheme } from "next-themes";
import { useForm } from "@gorth-com/primitive/cores/tanstack/form";
import { Button } from "@gorth-com/primitive/custom/button";
import { RadioGroup, RadioGroupItem } from "@gorth-com/primitive/custom/radio";
import { Checkbox } from "@gorth-com/primitive/default/checkbox";
import { Switch } from "@gorth-com/primitive/default/switch";
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldGroup,
  FieldLabel,
  FieldTitle,
} from "@gorth-com/primitive/default/field";
import { NativeSelect } from "@gorth-com/primitive/default/native-select";
import { ContentSection } from "@/components/preference/content-section";
import {
  appearanceFormSchema,
  displayFormSchema,
  notificationPreviewFormSchema,
} from "@/schemas/settings-preview";
import { emailPreferenceOptions as emailOptions, notificationPreferenceOptions as notificationOptions, displayPreferenceOptions as displayOptions } from "@/utils/renderer";


export function AppearanceSettings() {
  const id = useId();
  const { resolvedTheme, setTheme } = useTheme();
  const form = useForm({
    defaultValues: {
      theme: resolvedTheme === "dark" ? "dark" : "light",
      font: "inter",
    },
    validators: { onSubmit: appearanceFormSchema },
    onSubmit: ({ value }) => {
      setTheme(value.theme);
      document.documentElement.dataset.font = value.font;
    },
  });
  return (
    <ContentSection
      title="Appearance"
      description="Customize the appearance of the app."
    >
      <form
        onSubmit={(event) => {
          event.preventDefault();
          void form.handleSubmit();
        }}
      >
        <FieldGroup className="grid gap-4">
          <form.Field name="font">
            {(field) => (
              <Field>
                <FieldLabel htmlFor={id + "-font"}>Font</FieldLabel>
                <NativeSelect
                  id={id + "-font"}
                  name={field.name}
                  value={field.state.value}
                  onBlur={field.handleBlur}
                  onChange={(event) => field.handleChange(event.target.value)}
                >
                  <option value="inter">Inter</option>
                  <option value="manrope">Manrope</option>
                  <option value="system">System</option>
                </NativeSelect>
                <FieldDescription>
                  Set the font you want to use in the dashboard.
                </FieldDescription>
              </Field>
            )}
          </form.Field>
          <form.Field name="theme">
            {(field) => (
              <Field>
                <FieldLabel id={id + "-theme"}>Theme</FieldLabel>
                <RadioGroup
                  aria-labelledby={id + "-theme"}
                  value={field.state.value}
                  onValueChange={(value) => field.handleChange(String(value))}
                  className="grid max-w-md grid-cols-2 gap-8"
                >
                  <ThemePreview
                    value="light"
                    title="Light"
                    active={field.state.value === "light"}
                  />
                  <ThemePreview
                    value="dark"
                    title="Dark"
                    active={field.state.value === "dark"}
                  />
                </RadioGroup>
              </Field>
            )}
          </form.Field>
          <Button className="self-start" type="submit">
            Update preferences
          </Button>
        </FieldGroup>
      </form>
    </ContentSection>
  );
}


export function NotificationSettings() {
  const id = useId();
  const form = useForm({
    defaultValues: {
      type: "all",
      communication: false,
      marketing: false,
      social: true,
      mobile: false,
    },
    validators: { onSubmit: notificationPreviewFormSchema },
  });
  return (
    <ContentSection
      title="Notifications"
      description="Configure how you receive notifications."
    >
      <form
        onSubmit={(event) => {
          event.preventDefault();
          void form.handleSubmit();
        }}
      >
        <FieldGroup className="grid gap-4">
          <form.Field name="type">
            {(field) => (
              <Field>
                <FieldLabel id={id + "-type"}>Notify me about</FieldLabel>
                <RadioGroup
                  aria-labelledby={id + "-type"}
                  value={field.state.value}
                  onValueChange={(value) => field.handleChange(String(value))}
                >
                  {notificationOptions.map(([value, title]) => (
                    <Field key={value} orientation="horizontal">
                      <RadioGroupItem id={id + value} value={value} />
                      <FieldLabel htmlFor={id + value}>{title}</FieldLabel>
                    </Field>
                  ))}
                </RadioGroup>
              </Field>
            )}
          </form.Field>
          <FieldGroup className="grid gap-4">
            <FieldTitle>Email notifications</FieldTitle>
            {emailOptions.map(({ name, title, description }) => (
              <form.Field key={name} name={name}>
                {(field) => (
                  <Field orientation="horizontal">
                    <FieldContent>
                      <FieldLabel htmlFor={id + name}>{title}</FieldLabel>
                      <FieldDescription>{description}</FieldDescription>
                    </FieldContent>
                    <Switch
                      id={id + name}
                      checked={field.state.value}
                      onBlur={field.handleBlur}
                      onCheckedChange={field.handleChange}
                    />
                  </Field>
                )}
              </form.Field>
            ))}
            <Field orientation="horizontal" data-disabled>
              <FieldContent>
                <FieldLabel htmlFor={id + "-security"}>
                  Security emails
                </FieldLabel>
                <FieldDescription>
                  Receive emails about your account activity and security.
                </FieldDescription>
              </FieldContent>
              <Switch id={id + "-security"} checked disabled />
            </Field>
          </FieldGroup>
          <form.Field name="mobile">
            {(field) => (
              <FieldLabel htmlFor={id + "-mobile"}>
                <Field orientation="horizontal">
                  <Checkbox
                    id={id + "-mobile"}
                    checked={field.state.value}
                    onBlur={field.handleBlur}
                    onCheckedChange={(value) =>
                      field.handleChange(Boolean(value))
                    }
                  />
                  <FieldContent>
                    <FieldTitle>
                      Use different settings for my mobile devices
                    </FieldTitle>
                    <FieldDescription>
                      Manage mobile notifications in the mobile settings page.
                    </FieldDescription>
                  </FieldContent>
                </Field>
              </FieldLabel>
            )}
          </form.Field>
          <Button className="self-start" type="submit">
            Update notifications
          </Button>
        </FieldGroup>
      </form>
    </ContentSection>
  );
}


export function DisplaySettings() {
  const id = useId();
  const form = useForm({
    defaultValues: { selected: ["Recents", "Home"] },
    validators: { onSubmit: displayFormSchema },
  });
  return (
    <ContentSection
      title="Display"
      description="Turn items on or off to control what's displayed in the app."
    >
      <form
        onSubmit={(event) => {
          event.preventDefault();
          void form.handleSubmit();
        }}
      >
        <FieldGroup className="grid gap-4">
          <form.Field name="selected" mode="array">
            {(field) => (
              <FieldGroup className="grid gap-4">
                <FieldTitle>Sidebar</FieldTitle>
                <FieldDescription>
                  Select the items you want to display in the sidebar.
                </FieldDescription>
                {displayOptions.map((item) => (
                  <Field key={item} orientation="horizontal">
                    <Checkbox
                      id={id + item}
                      checked={field.state.value.includes(item)}
                      onBlur={field.handleBlur}
                      onCheckedChange={(checked) =>
                        field.handleChange((current) =>
                          checked
                            ? [...current, item]
                            : current.filter((value) => value !== item),
                        )
                      }
                    />
                    <FieldLabel htmlFor={id + item}>{item}</FieldLabel>
                  </Field>
                ))}
              </FieldGroup>
            )}
          </form.Field>
          <Button className="self-start" type="submit">
            Update display
          </Button>
        </FieldGroup>
      </form>
    </ContentSection>
  );
}

function ThemePreview({
  value,
  title,
  active,
}: {
  value: string;
  title: string;
  active: boolean;
}) {
  const dark = value === "dark";
  return (
    <FieldLabel>
      <RadioGroupItem value={value} className="sr-only" />
      <div
        className={`rounded-md border-2 p-1 ${active ? "border-primary" : "border-muted"}`}
      >
        <div
          className={`space-y-2 rounded-sm p-2 ${dark ? "bg-slate-950" : "bg-[#ecedef]"}`}
        >
          <div
            className={`space-y-2 rounded-md p-2 shadow-xs ${dark ? "bg-slate-800" : "bg-white"}`}
          >
            <div
              className={`h-2 w-20 rounded-lg ${dark ? "bg-slate-400" : "bg-[#ecedef]"}`}
            />
            <div
              className={`h-2 w-25 rounded-lg ${dark ? "bg-slate-400" : "bg-[#ecedef]"}`}
            />
          </div>
          {[0, 1].map((item) => (
            <div
              key={item}
              className={`flex items-center space-x-2 rounded-md p-2 shadow-xs ${dark ? "bg-slate-800" : "bg-white"}`}
            >
              <div
                className={`size-4 rounded-full ${dark ? "bg-slate-400" : "bg-[#ecedef]"}`}
              />
              <div
                className={`h-2 w-25 rounded-lg ${dark ? "bg-slate-400" : "bg-[#ecedef]"}`}
              />
            </div>
          ))}
        </div>
      </div>
      <span className="block w-full p-2 text-center">{title}</span>
    </FieldLabel>
  );
}
