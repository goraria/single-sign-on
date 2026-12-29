"use client";

import {
  useForm,
  useStore,
  type DeepValue,
} from "@gorth-com/primitive/cores/tanstack/form";
import { oauthClientFormSchema } from "@/schemas/oauth-client-form";

import { Modal } from "@/components/element/modal";
import { useEffect, useRef, useState } from "react";
import { toast } from "@gorth-com/primitive/base/toast";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  InputGroup,
  InputGroupInput,
  InputGroupAddon,
  InputGroupButton,
} from "@gorth-com/primitive/base/input-group";
import {
  forgetOAuthCredential,
  handoffOAuthCredential,
  oidcScopes,
  readOAuthCredential,
} from "@/utils/oauth";
import {
  toSsoApplicationFormState,
  toSsoApplicationPayload,
} from "@/utils/formatter";
import { Button } from "@gorth-com/primitive/base/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@gorth-com/primitive/base/card";
import { Checkbox } from "@gorth-com/primitive/base/checkbox";
import { StatusInput as Input } from "@gorth-com/primitive/base/input-status";
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldTitle,
} from "@gorth-com/primitive/base/field";
import {
  Select,
  SelectGroup,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@gorth-com/primitive/base/select";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@gorth-com/primitive/base/alert-dialog";
import { Badge } from "@gorth-com/primitive/base/badge";
import { cn } from "@gorth-com/primitive/cores/cn";
import { useLayout } from "@gorth-com/primitive/providers/layout";
import {
  Check,
  ChevronDown,
  Copy,
  RefreshCw,
} from "@gorth-com/primitive/cores/lucide";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@gorth-com/primitive/base/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@gorth-com/primitive/base/popover";
import { LoadingScreen } from "@/components/shared/loading";
import {
  useAdoptOAuthClientMutation,
  useOAuthScopeRegistryQuery,
  useCreateSsoApplicationMutation,
  useRotateSsoApplicationCredentialMutation,
  useDeleteSsoApplicationMutation,
  useSsoApplicationQuery,
  useUpdateSsoApplicationMutation,
} from "@/queries/admin";

import { OAuthBindings } from "@/components/admin/oauth-binding";
import { CommerceAccess } from "@/components/form/oauth-binding";
import { oauthAdminPaths } from "@/utils/constant";
import {
  TextField,
  TextAreaField,
  MultiSelectField,
  UriTableField,
} from "@/components/admin/oauth-fields";
import type {
  SsoApplication,
  SsoApplicationFormState,
} from "@/utils/interface";
import { tokenEndpointAuthMethodOptions, oauthGrantTypeOptions as grantTypeOptions, oauthResponseTypeOptions as responseTypeOptions, oauthEnvironmentOptions } from "@/utils/renderer";


const emptyApplication: SsoApplicationFormState = {
  id: "",
  clientId: "",
  name: "",
  environment: "production",
  description: "",
  homepageUrl: "",
  icon: "",
  redirectUris: [""],
  postLogoutRedirectUris: [],
  backchannelLogoutUri: "",
  clientCredentialsScopes: [],
  scopes: ["openid", "profile", "email", "offline_access"],
  grantTypes: ["authorization_code", "refresh_token"],
  responseTypes: ["code"],
  public: false,
  requirePKCE: true,
  tokenEndpointAuthMethod: "client_secret_basic",
  skipConsent: true,
  disabled: false,
};




export function ApplicationEditor({ id }: { id: string }) {
  const applicationQuery = useSsoApplicationQuery(id);
  const application = applicationQuery.data;

  if (applicationQuery.isLoading) return <LoadingScreen />;
  if (!application)
    return <Link href={oauthAdminPaths.client}>Back to OAuth clients</Link>;

  return <ApplicationForm key={application.id} application={application} />;
}

export function ApplicationForm({
  application,
}: {
  application?: SsoApplication;
}) {
  const registry = useOAuthScopeRegistryQuery();
  const scopeOptions = registry.data?.active.scopes ?? [];
  const machineScopeOptions = scopeOptions.filter(
    (scope) => !oidcScopes.some((oidcScope) => oidcScope === scope),
  );
  const router = useRouter();
  const { navbarBehavior, variant } = useLayout();
  const formApi = useForm({
    defaultValues: application
      ? toSsoApplicationFormState(application)
      : emptyApplication,
    validators: { onSubmit: oauthClientFormSchema },
    onSubmit: async ({ value }) => submit(value),
  });
  const form = useStore(formApi.store, (state) => state.values);
  const [createdCredential, setCreatedCredential] = useState<{
    id: string;
    clientId?: string;
    secret: string;
  } | null>(() => (application ? readOAuthCredential(application.id) : null));
  const [copied, setCopied] = useState({ id: false, secret: false });
  const copyTimers = useRef<
    Partial<Record<"id" | "secret", ReturnType<typeof setTimeout>>>
  >({});
  useEffect(
    () => () => {
      for (const timer of Object.values(copyTimers.current))
        clearTimeout(timer);
    },
    [],
  );
  const applicationId = application?.id;
  useEffect(() => {
    if (applicationId) forgetOAuthCredential(applicationId);
  }, [applicationId]);
  const changed =
    !application ||
    JSON.stringify(toSsoApplicationPayload(form)) !==
      JSON.stringify(
        toSsoApplicationPayload(toSsoApplicationFormState(application)),
      );
  const copy = async (value: string, field: "id" | "secret") => {
    try {
      await navigator.clipboard.writeText(value);
      clearTimeout(copyTimers.current[field]);
      setCopied((current) => ({ ...current, [field]: true }));
      // Match the existing Base UI toast provider's default timeout.
      copyTimers.current[field] = setTimeout(() => {
        setCopied((current) => ({ ...current, [field]: false }));
      }, 5000);
    } catch {
      toast.add({
        type: "error",
        description: "Unable to copy to clipboard. Please try again.",
      });
    }
  };
  const [adopt, adoption] = useAdoptOAuthClientMutation();
  const [createApplication, createResult] = useCreateSsoApplicationMutation();
  const [rotateCredential, rotateResult] =
    useRotateSsoApplicationCredentialMutation();
  const [confirmRotation, setConfirmRotation] = useState(false);
  const [authMethodOpen, setAuthMethodOpen] = useState(false);
  const [updateApplication, updateResult] = useUpdateSsoApplicationMutation();
  const [deleteApplication] = useDeleteSsoApplicationMutation();
  const [deleting, setDeleting] = useState(false);
  const [openingCreatedClient, setOpeningCreatedClient] = useState(false);
  const saving =
    createResult.isLoading ||
    updateResult.isLoading ||
    deleting ||
    rotateResult.isLoading;

  async function submit(form: SsoApplicationFormState) {
    if (saving || !changed) return;
    if (
      form.clientCredentialsScopes.length &&
      (!form.grantTypes.includes("client_credentials") || form.public)
    ) {
      toast.add({
        type: "error",
        description:
          "Machine scopes require client_credentials and a confidential client.",
      });
      return;
    }
    try {
      const payload = toSsoApplicationPayload(form);
      const saved = application
        ? await updateApplication({ id: application.id, payload }).unwrap()
        : await createApplication(payload).unwrap();
      if (!application) {
        if (saved.clientSecret) {
          handoffOAuthCredential({
            id: saved.id,
            clientId: saved.clientId,
            secret: saved.clientSecret,
          });
        }
        setOpeningCreatedClient(true);
        router.replace(`${oauthAdminPaths.client}/edit/${saved.id}`);
        return;
      }
      router.replace(oauthAdminPaths.client);
      toast.add({
        type: "success",
        description: "OAuth client updated successfully.",
      });
      router.refresh();
    } catch {
      // The mutation already displays the error toast.
    }
  }

  async function remove() {
    if (!application || deleting) return;
    setDeleting(true);
    try {
      await deleteApplication(application.id).unwrap();
      router.replace(oauthAdminPaths.client);
    } catch {
      setDeleting(false);
    }
  }

  function update<Key extends keyof SsoApplicationFormState>(
    key: Key,
    value: SsoApplicationFormState[Key],
  ) {
    if (key === "clientId") setCopied((current) => ({ ...current, id: false }));
    formApi.setFieldValue(
      key,
      value as DeepValue<SsoApplicationFormState, Key>,
    );
  }

  function updateListItem(
    key: "redirectUris" | "postLogoutRedirectUris",
    index: number,
    value: string,
  ) {
    update(
      key,
      form[key].map((item, itemIndex) => (itemIndex === index ? value : item)),
    );
  }

  function appendListItem(key: "redirectUris" | "postLogoutRedirectUris") {
    update(key, [...form[key], ""]);
  }

  function removeListItem(
    key: "redirectUris" | "postLogoutRedirectUris",
    index: number,
  ) {
    update(
      key,
      form[key].filter((_, itemIndex) => itemIndex !== index),
    );
  }

  if (deleting || createResult.isLoading || openingCreatedClient)
    return <LoadingScreen />;

  return (
    <div className="flex w-full flex-col gap-6">
      <form
        onSubmit={(event) => {
          event.preventDefault();
          void formApi.handleSubmit();
        }}
      >
        <FieldGroup className="grid gap-4">
          <div className="flex flex-wrap justify-end gap-2">
            <div className="flex flex-wrap gap-2 sm:justify-end">
              <Button
                type="button"
                variant="secondary"
                onClick={() => router.push(oauthAdminPaths.client)}
              >
                Cancel
              </Button>
              {application ? (
                <Modal
                  title="Delete OAuth client?"
                  description={`Delete ${application.name}? Existing grants will be revoked.`}
                  variant="alert"
                  confirmLabel="Delete"
                  onConfirm={() => void remove()}
                  trigger={
                    <Button
                      type="button"
                      variant="destructive"
                      disabled={saving}
                    >
                      Delete
                    </Button>
                  }
                />
              ) : null}
              <Button type="submit" disabled={saving || !changed}>
                {saving
                  ? "Saving..."
                  : application
                    ? "Save changes"
                    : "Create application"}
              </Button>
            </div>
          </div>

          <AlertDialog
            open={confirmRotation}
            onOpenChange={(open) => !saving && setConfirmRotation(open)}
          >
            <AlertDialogContent className="gap-0 overflow-hidden p-0 sm:max-w-sm">
              <AlertDialogHeader className="gap-2 p-4 text-left">
                <AlertDialogTitle>
                  {application?.tokenEndpointAuthMethod === "client_secret_post"
                    ? "Create a Basic replacement client?"
                    : "Generate a new client secret?"}
                </AlertDialogTitle>
                <AlertDialogDescription>
                  {application?.tokenEndpointAuthMethod === "client_secret_post"
                    ? "A new disabled Basic client will copy this client's scopes, resource links and callbacks. The old client remains unchanged. Save the new ID/secret, configure its exact service bindings and backend, then enable the replacement."
                    : "The current credential will stop working. The new secret is shown once; copy it to the service backend before enabling the client."}
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter className="border-t bg-muted/30 p-4">
                <AlertDialogCancel disabled={saving}>
                  Cancel
                </AlertDialogCancel>
                <Button
                  type="button"
                  size="default"
                  disabled={saving}
                  onClick={async () => {
                    if (!application) return;
                    try {
                      const result = await rotateCredential({
                        id: application.id,
                      }).unwrap();
                      clearTimeout(copyTimers.current.secret);
                      setCopied((current) => ({ ...current, secret: false }));
                      if (result.id !== application.id) {
                        handoffOAuthCredential({
                          id: result.id,
                          clientId: result.clientId,
                          secret: result.clientSecret,
                        });
                        router.replace(
                          `${oauthAdminPaths.client}/edit/${result.id}`,
                        );
                      } else
                        setCreatedCredential({
                          id: result.id,
                          clientId: result.clientId,
                          secret: result.clientSecret,
                        });
                      setConfirmRotation(false);
                    } catch {
                      // The mutation already displays the error toast.
                    }
                  }}
                >
                  Continue
                </Button>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
          <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(20rem,1fr)]">
            <div className="grid min-w-0 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle>Application details</CardTitle>
                  {application && !application.centrallyManaged ? (
                    <Button
                      type="button"
                      variant="outline"
                      disabled={adoption.isLoading}
                      onClick={() => {
                        void adopt(application.id)
                          .unwrap()
                          .then(() => router.refresh())
                          .catch(() => undefined);
                      }}
                    >
                      Adopt for central management
                    </Button>
                  ) : null}
                  {adoption.error ? (
                    <p role="alert">Unable to transfer client ownership.</p>
                  ) : null}
                  <CardDescription>
                    Basic client information shown throughout the SSO dashboard.
                    Adopting a client transfers ownership to SSO administrators
                    and trusts its registered web origins.
                  </CardDescription>
                </CardHeader>
                <CardContent className="grid gap-4 md:grid-cols-2">
                  <div className="grid gap-4 md:col-span-2 md:grid-cols-4">
                    <div className="min-w-0 md:col-span-2">
                      <formApi.Field name="name">
                        {(field) => (
                          <TextField
                            fieldErrors={
                              (field.state.meta.isBlurred || field.state.meta.errorMap.onSubmit !== undefined)
                                ? field.state.meta.errors
                                : undefined
                            }
                            label="Name"
                            id="oauth-client-name"
                          >
                            <Input
                              onBlur={field.handleBlur}
                              id="oauth-client-name"
                              value={field.state.value}
                              onChange={(event) =>
                                field.handleChange(event.target.value)
                              }
                              required
                            />
                          </TextField>
                        )}
                      </formApi.Field>
                    </div>
                    <formApi.Field name="environment">
                      {(field) => (
                        <TextField
                          fieldErrors={
                            (field.state.meta.isBlurred || field.state.meta.errorMap.onSubmit !== undefined)
                              ? field.state.meta.errors
                              : undefined
                          }
                          label="Environment"
                          id="oauth-client-environment"
                        >
                          <Select
                            items={oauthEnvironmentOptions}
                            value={field.state.value}
                            onValueChange={(value) =>
                              update(
                                "environment",
                                value === "local" ? "local" : "production",
                              )
                            }
                          >
                            <SelectTrigger
                              onBlur={field.handleBlur}
                              id="oauth-client-environment"
                              className="w-full"
                            >
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectGroup>
                                {oauthEnvironmentOptions.map(
                                  ({ value, label }) => (
                                    <SelectItem key={value} value={value}>
                                      {label}
                                    </SelectItem>
                                  ),
                                )}
                              </SelectGroup>
                            </SelectContent>
                          </Select>
                        </TextField>
                      )}
                    </formApi.Field>
                    {application ? (
                      <CommerceAccess
                        id={application.id}
                        environment={application.environment ?? "production"}
                      />
                    ) : (
                      <TextField label="Commerce access" id="commerce-access">
                        <Input
                          id="commerce-access"
                          disabled
                          placeholder="Available after creation"
                        />
                      </TextField>
                    )}
                  </div>
                  <div className="grid gap-4 md:col-span-2 md:grid-cols-2">
                    <div className="min-w-0">
                      <formApi.Field name="clientId">
                        {(field) => (
                          <TextField
                            fieldErrors={
                              (field.state.meta.isBlurred || field.state.meta.errorMap.onSubmit !== undefined)
                                ? field.state.meta.errors
                                : undefined
                            }
                            label="Client ID"
                          >
                            <InputGroup>
                              <InputGroupInput
                                onBlur={field.handleBlur}
                                aria-label="Client ID"
                                value={field.state.value}
                                readOnly={Boolean(application)}
                                placeholder="Choose an ID or generate one"
                                onChange={(event) =>
                                  field.handleChange(event.target.value)
                                }
                              />
                              <InputGroupAddon align="inline-end">
                                {!application && (
                                  <InputGroupButton className="size-9"
                                    size="icon-xs"
                                    aria-label="Generate client ID"
                                    onClick={() =>
                                      update(
                                        "clientId",
                                        crypto.randomUUID().replaceAll("-", ""),
                                      )
                                    }
                                  >
                                    <RefreshCw className="size-4" />
                                  </InputGroupButton>
                                )}
                                <InputGroupButton className="size-9"
                                  size="icon-xs"
                                  aria-label={
                                    copied.id
                                      ? "Client ID copied"
                                      : "Copy client ID"
                                  }
                                  disabled={!form.clientId}
                                  onClick={() => void copy(form.clientId, "id")}
                                >
                                  {copied.id ? (
                                    <Check className="size-4" />
                                  ) : (
                                    <Copy className="size-4" />
                                  )}
                                </InputGroupButton>
                              </InputGroupAddon>
                            </InputGroup>
                          </TextField>
                        )}
                      </formApi.Field>
                    </div>
                    <div className="min-w-0">
                      <TextField label="Client secret">
                        <InputGroup>
                          <InputGroupInput
                            aria-label="Client secret"
                            disabled
                            autoComplete="off"
                            value={
                              createdCredential?.secret ??
                              (application && !application.public
                                ? "****************"
                                : "")
                            }
                            placeholder="Generated after creation"
                          />
                          <InputGroupAddon align="inline-end">
                            {application &&
                              [
                                "client_secret_basic",
                                "client_secret_post",
                              ].includes(application.tokenEndpointAuthMethod) &&
                              !createdCredential && (
                                <InputGroupButton className="size-9"
                                  type="button"
                                  size="icon-xs"
                                  aria-label={
                                    application.tokenEndpointAuthMethod ===
                                    "client_secret_post"
                                      ? "Create Basic replacement"
                                      : "Rotate client secret"
                                  }
                                  disabled={
                                    saving || !application.centrallyManaged
                                  }
                                  onClick={() => setConfirmRotation(true)}
                                >
                                  <RefreshCw data-icon="inline-start" />
                                </InputGroupButton>
                              )}
                            <InputGroupButton className="size-9"
                              size="icon-xs"
                              aria-label={
                                copied.secret
                                  ? "Client secret copied"
                                  : "Copy client secret"
                              }
                              disabled={!createdCredential?.secret}
                              title={
                                createdCredential?.secret
                                  ? "Copy secret"
                                  : "Rotate to obtain a new secret"
                              }
                              onClick={() =>
                                createdCredential &&
                                void copy(createdCredential.secret, "secret")
                              }
                            >
                              {copied.secret ? (
                                <Check className="size-4" />
                              ) : (
                                <Copy className="size-4" />
                              )}
                            </InputGroupButton>
                          </InputGroupAddon>
                        </InputGroup>
                      </TextField>
                    </div>
                  </div>
                  <formApi.Field name="homepageUrl">
                    {(field) => (
                      <TextField
                        fieldErrors={
                          (field.state.meta.isBlurred || field.state.meta.errorMap.onSubmit !== undefined)
                            ? field.state.meta.errors
                            : undefined
                        }
                        label="Homepage URL"
                      >
                        <Input
                          onBlur={field.handleBlur}
                          type="url"
                          value={field.state.value}
                          onChange={(event) =>
                            field.handleChange(event.target.value)
                          }
                        />
                      </TextField>
                    )}
                  </formApi.Field>
                  <formApi.Field name="icon">
                    {(field) => (
                      <TextField
                        fieldErrors={
                          (field.state.meta.isBlurred || field.state.meta.errorMap.onSubmit !== undefined)
                            ? field.state.meta.errors
                            : undefined
                        }
                        label="Icon URL"
                      >
                        <Input
                          onBlur={field.handleBlur}
                          type="url"
                          value={field.state.value}
                          onChange={(event) =>
                            field.handleChange(event.target.value)
                          }
                        />
                      </TextField>
                    )}
                  </formApi.Field>
                  <div className="md:col-span-2">
                    <formApi.Field name="backchannelLogoutUri">
                      {(field) => (
                        <Field
                          data-invalid={(field.state.meta.isBlurred || field.state.meta.errorMap.onSubmit !== undefined) && !field.state.meta.isValid}
                          data-disabled={
                            form.environment === "local" || undefined
                          }
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <FieldLabel htmlFor="backchannel-logout-uri">
                              Backchannel logout URL
                            </FieldLabel>
                            <span
                              id="backchannel-logout-hint"
                              className="text-sm text-muted-foreground"
                            >
                              Leave blank for Local
                            </span>
                          </div>
                          <Input
                            id="backchannel-logout-uri"
                            name={field.name}
                            type="url"
                            onBlur={field.handleBlur}
                            aria-invalid={(field.state.meta.isBlurred || field.state.meta.errorMap.onSubmit !== undefined) && !field.state.meta.isValid}
                            aria-describedby="backchannel-logout-hint"
                            disabled={form.environment === "local"}
                            value={
                              form.environment === "local"
                                ? ""
                                : field.state.value
                            }
                            onChange={(event) =>
                              field.handleChange(event.target.value)
                            }
                          />
                          <FieldError errors={field.state.meta.errors} />
                        </Field>
                      )}
                    </formApi.Field>
                  </div>
                  <div className="md:col-span-2">
                    <formApi.Field name="description">
                      {(field) => (
                        <TextAreaField
                          onBlur={field.handleBlur}
                          fieldErrors={
                            (field.state.meta.isBlurred || field.state.meta.errorMap.onSubmit !== undefined)
                              ? field.state.meta.errors
                              : undefined
                          }
                          label="Description"
                          value={field.state.value}
                          onChange={(value) => field.handleChange(value)}
                        />
                      )}
                    </formApi.Field>
                  </div>
                </CardContent>
              </Card>

              {application ? <OAuthBindings id={application.id} /> : null}
              <formApi.Field name="redirectUris">
                {(field) => (
                  <UriTableField
                    title="Redirect URIs"
                    description="Allowed callback destinations after authorization."
                    values={field.state.value}
                    fieldErrors={field.state.meta.errors}
                    onBlur={field.handleBlur}
                    required={form.grantTypes.includes("authorization_code")}
                    onAdd={() => appendListItem("redirectUris")}
                    onChange={(index, value) =>
                      updateListItem("redirectUris", index, value)
                    }
                    onRemove={(index) => removeListItem("redirectUris", index)}
                  />
                )}
              </formApi.Field>

              <formApi.Field name="postLogoutRedirectUris">
                {(field) => (
                  <UriTableField
                    title="Post logout redirect URIs"
                    description="Allowed destinations after an SSO session ends."
                    values={field.state.value}
                    fieldErrors={field.state.meta.errors}
                    onBlur={field.handleBlur}
                    onAdd={() => appendListItem("postLogoutRedirectUris")}
                    onChange={(index, value) =>
                      updateListItem("postLogoutRedirectUris", index, value)
                    }
                    onRemove={(index) =>
                      removeListItem("postLogoutRedirectUris", index)
                    }
                  />
                )}
              </formApi.Field>
            </div>

            <Card
              className={cn(
                "xl:sticky",
                navbarBehavior === "scroll"
                  ? "xl:top-6"
                  : variant === "floating"
                    ? "xl:top-24"
                    : "xl:top-20",
              )}
            >
              <CardHeader>
                <CardTitle>OAuth configuration</CardTitle>
                <CardDescription>
                  Protocol capabilities and client security behavior.
                </CardDescription>
              </CardHeader>
              <CardContent className="gap-5">
                <formApi.Field name="scopes">
                  {(field) => (
                    <MultiSelectField
                      onBlur={field.handleBlur}
                      fieldErrors={
                        (field.state.meta.isBlurred || field.state.meta.errorMap.onSubmit !== undefined)
                          ? field.state.meta.errors
                          : undefined
                      }
                      label="Scopes"
                      placeholder="Select scopes"
                      options={scopeOptions}
                      value={field.state.value}
                      onChange={(value) => field.handleChange(value)}
                    />
                  )}
                </formApi.Field>
                <formApi.Field name="clientCredentialsScopes">
                  {(field) => (
                    <MultiSelectField
                      onBlur={field.handleBlur}
                      fieldErrors={
                        (field.state.meta.isBlurred || field.state.meta.errorMap.onSubmit !== undefined)
                          ? field.state.meta.errors
                          : undefined
                      }
                      label="Machine scopes"
                      placeholder="No machine access"
                      options={machineScopeOptions}
                      value={field.state.value}
                      onChange={(value) => field.handleChange(value)}
                    />
                  )}
                </formApi.Field>
                <formApi.Field name="grantTypes">
                  {(field) => (
                    <MultiSelectField
                      onBlur={field.handleBlur}
                      fieldErrors={
                        (field.state.meta.isBlurred || field.state.meta.errorMap.onSubmit !== undefined)
                          ? field.state.meta.errors
                          : undefined
                      }
                      label="Grant types"
                      placeholder="Select grant types"
                      options={grantTypeOptions}
                      value={field.state.value}
                      onChange={(grantTypes) => {
                        update("grantTypes", grantTypes);
                        update(
                          "responseTypes",
                          grantTypes.includes("authorization_code")
                            ? ["code"]
                            : [],
                        );
                      }}
                    />
                  )}
                </formApi.Field>
                <formApi.Field name="responseTypes">
                  {(field) => (
                    <MultiSelectField
                      onBlur={field.handleBlur}
                      fieldErrors={
                        (field.state.meta.isBlurred || field.state.meta.errorMap.onSubmit !== undefined)
                          ? field.state.meta.errors
                          : undefined
                      }
                      label="Response types"
                      placeholder="Select response types"
                      options={responseTypeOptions}
                      value={field.state.value}
                      onChange={(value) => field.handleChange(value)}
                    />
                  )}
                </formApi.Field>
                <formApi.Field name="tokenEndpointAuthMethod">
                  {(field) => (
                    <Field
                      data-invalid={(field.state.meta.isBlurred || field.state.meta.errorMap.onSubmit !== undefined) && !field.state.meta.isValid}
                      data-disabled={Boolean(application) || undefined}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <FieldLabel htmlFor="oauth-token-auth-method">
                          Token endpoint auth method
                        </FieldLabel>
                        <span className="text-sm leading-none text-muted-foreground">
                          {
                            tokenEndpointAuthMethodOptions.find(
                              ({ value }) => value === field.state.value,
                            )?.label
                          }
                        </span>
                      </div>
                      <Popover
                        open={authMethodOpen}
                        onOpenChange={setAuthMethodOpen}
                      >
                        <PopoverTrigger
                          render={
                            <Button
                              id="oauth-token-auth-method"
                              type="button"
                              onBlur={field.handleBlur}
                              aria-invalid={(field.state.meta.isBlurred || field.state.meta.errorMap.onSubmit !== undefined) && !field.state.meta.isValid}
                              variant="outline"
                              className="w-full justify-between"
                              disabled={Boolean(application)}
                            />
                          }
                        >
                          <Badge variant="secondary">{field.state.value}</Badge>
                          <ChevronDown data-icon="inline-end" />
                        </PopoverTrigger>
                        <PopoverContent
                          align="start"
                          className="w-(--anchor-width) p-0"
                        >
                          <Command className="p-0">
                            <CommandInput placeholder="Search authentication methods..." />
                            <CommandList>
                              <CommandEmpty>No methods found.</CommandEmpty>
                              <CommandGroup>
                                {tokenEndpointAuthMethodOptions.map(
                                  ({ value, label }) => (
                                    <CommandItem
                                      key={value}
                                      value={value}
                                      keywords={[label]}
                                      showCheck={false}
                                      onSelect={() => {
                                        if (application) return;
                                        field.handleChange(value);
                                        update("public", value === "none");
                                        setAuthMethodOpen(false);
                                      }}
                                    >
                                      <span
                                        aria-hidden="true"
                                        className="flex size-4 shrink-0 items-center justify-center rounded-full border border-input"
                                      >
                                        {field.state.value === value && (
                                          <span className="size-2 rounded-full bg-primary" />
                                        )}
                                      </span>
                                      {value}
                                      {field.state.value === value && (
                                        <span className="sr-only">
                                          Currently selected
                                        </span>
                                      )}
                                    </CommandItem>
                                  ),
                                )}
                              </CommandGroup>
                            </CommandList>
                          </Command>
                        </PopoverContent>
                      </Popover>
                      <FieldError errors={field.state.meta.errors} />
                    </Field>
                  )}
                </formApi.Field>

                <FieldGroup className="grid gap-4 pt-1">
                  {(
                    [
                      [
                        "public",
                        "Public client",
                        "Derived from the token endpoint authentication method.",
                      ],
                      [
                        "requirePKCE",
                        "Require PKCE",
                        "Require a code verifier for authorization code exchange.",
                      ],
                      [
                        "skipConsent",
                        "Skip consent",
                        "Allow this trusted client to bypass the consent screen.",
                      ],
                      [
                        "disabled",
                        "Disabled",
                        "Prevent this client from starting new OAuth flows.",
                      ],
                    ] as const
                  ).map(([key, label, description]) => {
                    const id = `oauth-client-${key}`;
                    const disabled =
                      key === "public" ||
                      (Boolean(application) && key === "requirePKCE");
                    return (
                      <formApi.Field key={key} name={key}>
                        {(field) => (
                          <FieldLabel htmlFor={id}>
                            <Field
                              orientation="horizontal"
                              className="gap-4"
                              data-disabled={disabled || undefined}
                            >
                              <Checkbox
                                id={id}
                                name={field.name}
                                checked={field.state.value}
                                onBlur={field.handleBlur}
                                onCheckedChange={(checked) =>
                                  field.handleChange(Boolean(checked))
                                }
                                disabled={disabled}
                              />
                              <FieldContent>
                                <FieldTitle>{label}</FieldTitle>
                                <FieldDescription>
                                  {description}
                                </FieldDescription>
                                <FieldError errors={field.state.meta.errors} />
                              </FieldContent>
                            </Field>
                          </FieldLabel>
                        )}
                      </formApi.Field>
                    );
                  })}
                </FieldGroup>
              </CardContent>
            </Card>
          </div>
        </FieldGroup>
      </form>
    </div>
  );
}
