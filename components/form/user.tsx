"use client";

import { DatePickerInput } from "@/components/shared/date-picker"
import { useForm } from "@gorth-com/primitive/cores/tanstack/form";
import { userCreateFormSchema, userEditFormSchema } from "@/schemas/user-form";

import { useRouter } from "next/navigation";
import { Button } from "@gorth-com/primitive/custom/button";
import { Checkbox } from "@gorth-com/primitive/default/checkbox";
import { Label } from "@gorth-com/primitive/default/label";
import { Input } from "@gorth-com/primitive/default/input";
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@gorth-com/primitive/default/field";
import {
  Select,
  SelectGroup,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@gorth-com/primitive/custom/select";
import { PasswordInput } from "@gorth-com/primitive/custom/input-password";
import { LoadingScreen } from "@/components/shared/loading";
import { userRoles } from "@/utils/renderer";
import {
  useCreateUserMutation,
  useUpdateUserMutation,
  useUserQuery,
} from "@/queries/admin";
import type {
  AdminUser,
  AdminUserPayload,
  UserFormState,
} from "@/utils/interface";

const emptyUser: UserFormState = {
  firstName: "",
  lastName: "",
  username: "",
  name: "",
  email: "",
  image: "",
  role: "user",
  emailVerified: false,
  banned: false,
  banExpires: "",
  banReason: "",
  password: "",
};

function toDateTimeLocal(value: string | null) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";

  const offset = date.getTimezoneOffset() * 60_000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 16);
}

function toUserFormState(user: AdminUser): UserFormState {
  return {
    firstName: user.firstName ?? "",
    lastName: user.lastName ?? "",
    username: user.username ?? "",
    name: user.name,
    email: user.email,
    image: user.image ?? "",
    role: user.role,
    emailVerified: user.emailVerified,
    banned: user.banned,
    banExpires: toDateTimeLocal(user.banExpires),
    banReason: user.banReason ?? "",
    password: "",
  };
}

export function UserEditor({ id }: { id: string }) {
  const userQuery = useUserQuery(id);
  const user = userQuery.data;

  if (userQuery.isLoading) return <LoadingScreen />;
  if (userQuery.error || !user) {
    return (
      <div className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">
        {userQuery.error?.message ?? "User not found"}
      </div>
    );
  }

  return <UserForm user={user} />;
}

export function UserForm({ user }: { user?: AdminUser }) {
  const router = useRouter();
  const formApi = useForm({
    defaultValues: user ? toUserFormState(user) : emptyUser,
    validators: { onSubmit: user ? userEditFormSchema : userCreateFormSchema },
    onSubmit: async ({ value }) => submit(value),
  });
  const [createUser, createResult] = useCreateUserMutation();
  const [updateUser, updateResult] = useUpdateUserMutation();
  const saving = createResult.isLoading || updateResult.isLoading;
  const error = createResult.error ?? updateResult.error;

  async function submit(form: UserFormState) {
    const payload: AdminUserPayload = {
      firstName: form.firstName.trim(),
      lastName: form.lastName.trim(),
      username: form.username.trim(),
      name: form.name.trim(),
      email: form.email.trim(),
      image: form.image.trim() || null,
      role: form.role,
      emailVerified: form.emailVerified,
      banned: form.banned,
      banExpires: form.banExpires
        ? new Date(form.banExpires).toISOString()
        : null,
      banReason: form.banReason.trim() || null,
      password: form.password,
    };

    try {
      const saved = user
        ? await updateUser({
            id: user.id,
            payload: {
              ...payload,
              password: payload.password || undefined,
            },
          }).unwrap()
        : await createUser(payload).unwrap();

      router.replace(`/admin/user/edit/${saved.id}`);
      router.refresh();
    } catch {
      // Caller exposes the normalized error through the mutation result.
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">
          {user ? "Edit user" : "Create user"}
        </h1>
        <p className="text-muted-foreground">
          Manage the account profile, access role, verification, and password.
        </p>
      </div>
      {error ? (
        <div className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {error.message}
        </div>
      ) : null}
      <form
        onSubmit={(event) => {
          event.preventDefault();
          void formApi.handleSubmit();
        }}
        className="flex flex-col gap-6 rounded-lg border p-4 md:p-6"
      >
        <FieldGroup className="grid gap-4">
          <div className="grid gap-4 md:grid-cols-2">
            <formApi.Field name="firstName">
              {(field) => (
                <TextField label="First name" htmlFor="firstName">
                  <Input
                    id="firstName"
                    placeholder="First name"
                    value={field.state.value}
                    onBlur={field.handleBlur}
                    onChange={(event) => field.handleChange(event.target.value)}
                    required
                  />
                  {(field.state.meta.isBlurred || field.state.meta.errorMap.onSubmit !== undefined) && !field.state.meta.isValid && (
                    <FieldError errors={field.state.meta.errors} />
                  )}
                </TextField>
              )}
            </formApi.Field>
            <formApi.Field name="lastName">
              {(field) => (
                <TextField label="Last name" htmlFor="lastName">
                  <Input
                    id="lastName"
                    placeholder="Last name"
                    value={field.state.value}
                    onBlur={field.handleBlur}
                    onChange={(event) => field.handleChange(event.target.value)}
                    required
                  />
                  {(field.state.meta.isBlurred || field.state.meta.errorMap.onSubmit !== undefined) && !field.state.meta.isValid && (
                    <FieldError errors={field.state.meta.errors} />
                  )}
                </TextField>
              )}
            </formApi.Field>
            <formApi.Field name="username">
              {(field) => (
                <TextField label="Username" htmlFor="username">
                  <Input
                    onBlur={field.handleBlur}
                    id="username"
                    placeholder="username"
                    value={field.state.value}
                    onChange={(event) =>
                      field.handleChange(event.target.value.toLowerCase())
                    }
                    minLength={5}
                    maxLength={32}
                    pattern="[a-z0-9._]+"
                    required
                  />
                  {(field.state.meta.isBlurred || field.state.meta.errorMap.onSubmit !== undefined) && !field.state.meta.isValid && (
                    <FieldError errors={field.state.meta.errors} />
                  )}
                </TextField>
              )}
            </formApi.Field>
            <formApi.Field name="name">
              {(field) => (
                <TextField label="Display name" htmlFor="name">
                  <Input
                    id="name"
                    placeholder="Display name"
                    value={field.state.value}
                    onBlur={field.handleBlur}
                    onChange={(event) => field.handleChange(event.target.value)}
                    required
                  />
                  {(field.state.meta.isBlurred || field.state.meta.errorMap.onSubmit !== undefined) && !field.state.meta.isValid && (
                    <FieldError errors={field.state.meta.errors} />
                  )}
                </TextField>
              )}
            </formApi.Field>
            <formApi.Field name="email">
              {(field) => (
                <TextField label="Email" htmlFor="email">
                  <Input
                    id="email"
                    type="email"
                    placeholder="name@example.com"
                    value={field.state.value}
                    onBlur={field.handleBlur}
                    onChange={(event) => field.handleChange(event.target.value)}
                    required
                  />
                  {(field.state.meta.isBlurred || field.state.meta.errorMap.onSubmit !== undefined) && !field.state.meta.isValid && (
                    <FieldError errors={field.state.meta.errors} />
                  )}
                </TextField>
              )}
            </formApi.Field>
            <formApi.Field name="role">
              {(field) => (
                <TextField label="Role" htmlFor="role">
                  <Select
                    value={field.state.value}
                    onValueChange={(value) =>
                      field.handleChange(value as AdminUser["role"])
                    }
                  >
                    <SelectTrigger
                      onBlur={field.handleBlur} id="role" className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectGroup>
                        {userRoles.map((role) => (
                          <SelectItem key={role.value} value={role.value}>
                            {role.label}
                          </SelectItem>
                        ))}
                      </SelectGroup>
                    </SelectContent>
                  </Select>
                  {(field.state.meta.isBlurred || field.state.meta.errorMap.onSubmit !== undefined) && !field.state.meta.isValid && (
                    <FieldError errors={field.state.meta.errors} />
                  )}
                </TextField>
              )}
            </formApi.Field>
            <formApi.Field name="image">
              {(field) => (
                <TextField label="Avatar URL" htmlFor="image">
                  <Input
                    id="image"
                    type="url"
                    placeholder="https://example.com/avatar.png"
                    value={field.state.value}
                    onBlur={field.handleBlur}
                    onChange={(event) => field.handleChange(event.target.value)}
                  />
                  {(field.state.meta.isBlurred || field.state.meta.errorMap.onSubmit !== undefined) && !field.state.meta.isValid && (
                    <FieldError errors={field.state.meta.errors} />
                  )}
                </TextField>
              )}
            </formApi.Field>
            <formApi.Field name="banExpires">
              {(field) => (
                <TextField label="Ban expires" htmlFor="banExpires">
                  <DatePickerInput
                    id="banExpires"
                    withTime
                    value={field.state.value}
                    onBlur={field.handleBlur}
                    onValueChange={(next) => field.handleChange(next)}
                  />
                  {(field.state.meta.isBlurred || field.state.meta.errorMap.onSubmit !== undefined) && !field.state.meta.isValid && (
                    <FieldError errors={field.state.meta.errors} />
                  )}
                </TextField>
              )}
            </formApi.Field>
            <formApi.Field name="banReason">
              {(field) => (
                <TextField label="Ban reason" htmlFor="banReason">
                  <Input
                    id="banReason"
                    value={field.state.value}
                    onBlur={field.handleBlur}
                    onChange={(event) => field.handleChange(event.target.value)}
                  />
                  {(field.state.meta.isBlurred || field.state.meta.errorMap.onSubmit !== undefined) && !field.state.meta.isValid && (
                    <FieldError errors={field.state.meta.errors} />
                  )}
                </TextField>
              )}
            </formApi.Field>
          </div>
          <formApi.Field name="password">
            {(field) => (
              <TextField
                label={user ? "New password" : "Password"}
                htmlFor="password"
              >
                <PasswordInput
                  id="password"
                  name={field.name}
                  placeholder={
                    user ? "Leave blank to keep current password" : "Password"
                  }
                  value={field.state.value}
                  onBlur={field.handleBlur}
                  onClear={() => field.handleChange("")}
                  onChange={(event) => field.handleChange(event.target.value)}
                  aria-invalid={(field.state.meta.isBlurred || field.state.meta.errorMap.onSubmit !== undefined) && !field.state.meta.isValid}
                  minLength={8}
                  required={!user}
                />
                <FieldError errors={field.state.meta.errors} />
              </TextField>
            )}
          </formApi.Field>
          {(["emailVerified", "banned"] as const).map((name) => (
            <formApi.Field key={name} name={name}>
              {(field) => (
                <Field orientation="horizontal">
                  <Checkbox
                    id={name}
                    name={field.name}
                    checked={field.state.value}
                    onBlur={field.handleBlur}
                    onCheckedChange={(checked) =>
                      field.handleChange(Boolean(checked))
                    }
                  />
                  <Label htmlFor={name}>
                    {name === "emailVerified" ? "Email verified" : "Banned"}
                  </Label>
                  <FieldError errors={field.state.meta.errors} />
                </Field>
              )}
            </formApi.Field>
          ))}
          <div className="flex flex-wrap gap-2">
            <Button type="submit" disabled={saving}>
              {saving ? "Saving..." : user ? "Save changes" : "Create user"}
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => router.push("/admin/user")}
            >
              Cancel
            </Button>
          </div>
        </FieldGroup>
      </form>
    </div>
  );
}

function TextField({
  label,
  htmlFor,
  children,
}: {
  label: string;
  htmlFor: string;
  children: React.ReactNode;
}) {
  return (
    <Field>
      <FieldLabel htmlFor={htmlFor}>{label}</FieldLabel>
      {children}
    </Field>
  );
}
