"use client";

import { type FormEvent, useEffect, useRef, useState } from "react";
import { toast } from "@gorth-com/primitive/custom/toast";
import { useRouter } from "next/navigation";
import {
  InputGroup,
  InputGroupInput,
  InputGroupAddon,
  InputGroupButton,
} from "@gorth-com/primitive/default/input-group";
import {
  forgetOAuthCredential,
  handoffOAuthCredential,
  readOAuthCredential,
} from "@/utils/oauth";
import {
  toSsoApplicationFormState,
  toSsoApplicationPayload,
} from "@/utils/formatter";
import { Button } from "@gorth-com/primitive/custom/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@gorth-com/primitive/default/card";
import { Checkbox } from "@gorth-com/primitive/default/checkbox";
import { StatusInput as Input } from "@gorth-com/primitive/custom/input-status";
import { Label } from "@gorth-com/primitive/default/label";
import { Field } from "@gorth-com/primitive/default/field";
import {
  Select,
  SelectGroup,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@gorth-com/primitive/custom/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@gorth-com/primitive/default/dialog";
import { Check, Copy, RefreshCw } from "@gorth-com/primitive/cores/lucide";
import { LoadingScreen } from "@/features/shared/loading";
import {
  useAdoptOAuthClientMutation,
  useOAuthScopeRegistryQuery,
  useCreateSsoApplicationMutation,
  useRotateSsoApplicationCredentialMutation,
  useDeleteSsoApplicationMutation,
  useSsoApplicationQuery,
  useUpdateSsoApplicationMutation,
} from "@/queries/admin";

import {
  CommerceAccess,
  OAuthBindings,
} from "@/components/admin/oauth-binding";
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

const grantTypeOptions = [
  "authorization_code",
  "refresh_token",
  "client_credentials",
] as const;

const responseTypeOptions = ["code"] as const;

const environmentOptions = [
  { value: "production", label: "Production" },
  { value: "local", label: "Local" },
] as const;

const grantTypeLabels = {
  authorization_code: "Authorization code",
  refresh_token: "Refresh token",
  client_credentials: "Client credentials",
};

const responseTypeLabels = { code: "Authorization code" };

const tokenEndpointAuthMethodOptions = [
  { value: "none", label: "None" },
  { value: "client_secret_basic", label: "Client secret (Basic)" },
  { value: "client_secret_post", label: "Client secret (POST, legacy)" },
] as const;

export function ApplicationEditor({ id }: { id: string }) {
  const applicationQuery = useSsoApplicationQuery(id);
  const application = applicationQuery.data;
  const error = applicationQuery.error?.message;

  if (applicationQuery.isLoading) return <LoadingScreen />;
  if (error || !application)
    return (
      <div className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">
        {error ?? "Application not found"}
      </div>
    );

  return <ApplicationForm key={application.id} application={application} />;
}

export function ApplicationForm({
  application,
}: {
  application?: SsoApplication;
}) {
  const registry = useOAuthScopeRegistryQuery();
  const scopeOptions = registry.data?.active.scopes ?? [];
  const router = useRouter();
  const [form, setForm] = useState(() =>
    application ? toSsoApplicationFormState(application) : emptyApplication,
  );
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
  const [updateApplication, updateResult] = useUpdateSsoApplicationMutation();
  const [deleteApplication, deleteResult] = useDeleteSsoApplicationMutation();
  const saving =
    createResult.isLoading ||
    updateResult.isLoading ||
    deleteResult.isLoading ||
    rotateResult.isLoading;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving || !changed) return;
    try {
      const payload = toSsoApplicationPayload(form);
      const saved = application
        ? await updateApplication({ id: application.id, payload }).unwrap()
        : await createApplication(payload).unwrap();
      if (saved.clientSecret) {
        handoffOAuthCredential({
          id: saved.id,
          clientId: saved.clientId,
          secret: saved.clientSecret,
        });
        router.replace(`${oauthAdminPaths.client}/edit/${saved.id}`);
        return;
      }
      router.replace(
        application
          ? oauthAdminPaths.client
          : `${oauthAdminPaths.client}/edit/${saved.id}`,
      );
      if (application)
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
    if (
      !application ||
      !window.confirm(
        `Delete ${application.name}? Existing grants will be revoked.`,
      )
    )
      return;
    try {
      await deleteApplication(application.id).unwrap();
      toast.add({
        type: "success",
        description: "OAuth client deleted successfully.",
      });
      router.replace(oauthAdminPaths.client);
      router.refresh();
    } catch {
      // The mutation already displays the error toast.
    }
  }

  function update<Key extends keyof SsoApplicationFormState>(
    key: Key,
    value: SsoApplicationFormState[Key],
  ) {
    if (key === "clientId") setCopied((current) => ({ ...current, id: false }));
    setForm((current) => ({ ...current, [key]: value }));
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

  return (
    <div className="flex w-full flex-col gap-6">
      <form onSubmit={submit} className="space-y-6">
        <div className="flex flex-wrap justify-end gap-2">
          <div className="flex flex-wrap gap-2 sm:justify-end">
            <Button
              type="button"
              variant="outline"
              onClick={() => router.push(oauthAdminPaths.client)}
            >
              Cancel
            </Button>
            {application ? (
              <Button
                type="button"
                variant="destructive"
                disabled={saving}
                onClick={() => void remove()}
              >
                Delete
              </Button>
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

        <Dialog
          open={confirmRotation}
          onOpenChange={(open) => !saving && setConfirmRotation(open)}
        >
          <DialogContent>
            <DialogHeader>
              <DialogTitle>
                {application?.tokenEndpointAuthMethod === "client_secret_post"
                  ? "Create a Basic replacement client?"
                  : "Generate a new client secret?"}
              </DialogTitle>
              <DialogDescription>
                {application?.tokenEndpointAuthMethod === "client_secret_post"
                  ? "A new disabled Basic client will copy this client's scopes, resource links and callbacks. The old client remains unchanged. Save the new ID/secret, configure its exact service bindings and backend, then enable the replacement."
                  : "The current credential will stop working. The new secret is shown once; copy it to the service backend before enabling the client."}
              </DialogDescription>
            </DialogHeader>
            <Button
              type="button"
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
              {application?.tokenEndpointAuthMethod === "client_secret_post"
                ? "Create replacement"
                : "Confirm rotation"}
            </Button>
          </DialogContent>
        </Dialog>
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
                    Adopt for central management (master)
                  </Button>
                ) : null}
                {adoption.error ? (
                  <p role="alert">
                    Unable to transfer client ownership. Master access is
                    required.
                  </p>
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
                    <TextField label="Name" id="oauth-client-name">
                      <Input
                        id="oauth-client-name"
                        value={form.name}
                        onChange={(event) => update("name", event.target.value)}
                        required
                      />
                    </TextField>
                  </div>
                  <TextField label="Environment" id="oauth-client-environment">
                    <Select
                      items={environmentOptions}
                      value={form.environment}
                      onValueChange={(value) =>
                        update(
                          "environment",
                          value === "local" ? "local" : "production",
                        )
                      }
                    >
                      <SelectTrigger
                        id="oauth-client-environment"
                        className="w-full"
                      >
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectGroup>
                          {environmentOptions.map(({ value, label }) => (
                            <SelectItem key={value} value={value}>
                              {label}
                            </SelectItem>
                          ))}
                        </SelectGroup>
                      </SelectContent>
                    </Select>
                  </TextField>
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
                    <TextField label="Client ID">
                      <InputGroup>
                        <InputGroupInput
                          aria-label="Client ID"
                          value={form.clientId}
                          readOnly={Boolean(application)}
                          placeholder="Choose an ID or generate one"
                          onChange={(event) =>
                            update("clientId", event.target.value)
                          }
                        />
                        <InputGroupAddon align="inline-end">
                          {!application && (
                            <InputGroupButton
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
                          <InputGroupButton
                            size="icon-xs"
                            aria-label={
                              copied.id ? "Client ID copied" : "Copy client ID"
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
                          <InputGroupButton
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
                <div className="grid items-start gap-4 md:col-span-2 md:grid-cols-4">
                  <div className="min-w-0 md:col-span-3">
                    <Field
                      className="gap-1.5"
                      data-disabled={form.environment === "local" || undefined}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <Label htmlFor="backchannel-logout-uri">
                          Backchannel logout URL
                        </Label>
                        <span
                          id="backchannel-logout-hint"
                          className="text-sm text-muted-foreground"
                        >
                          Leave blank for Local
                        </span>
                      </div>
                      <Input
                        id="backchannel-logout-uri"
                        type="url"
                        aria-describedby="backchannel-logout-hint"
                        disabled={form.environment === "local"}
                        value={
                          form.environment === "local"
                            ? ""
                            : form.backchannelLogoutUri
                        }
                        onChange={(event) =>
                          update("backchannelLogoutUri", event.target.value)
                        }
                      />
                    </Field>
                  </div>
                  {application &&
                    ["client_secret_basic", "client_secret_post"].includes(
                      application.tokenEndpointAuthMethod,
                    ) &&
                    !createdCredential && (
                      <Button
                        type="button"
                        variant="outline"
                        className="h-auto min-h-9 w-full self-end whitespace-normal"
                        disabled={saving || !application.centrallyManaged}
                        onClick={() => setConfirmRotation(true)}
                      >
                        {application.tokenEndpointAuthMethod ===
                        "client_secret_post"
                          ? "Create Basic replacement"
                          : "Generate / rotate secret"}
                      </Button>
                    )}
                </div>
                <TextField label="Homepage URL">
                  <Input
                    type="url"
                    value={form.homepageUrl}
                    onChange={(event) =>
                      update("homepageUrl", event.target.value)
                    }
                  />
                </TextField>
                <TextField label="Icon URL">
                  <Input
                    type="url"
                    value={form.icon}
                    onChange={(event) => update("icon", event.target.value)}
                  />
                </TextField>
                <div className="md:col-span-2">
                  <TextAreaField
                    label="Description"
                    value={form.description}
                    onChange={(value) => update("description", value)}
                  />
                </div>
              </CardContent>
            </Card>

            {application ? <OAuthBindings id={application.id} /> : null}
            <UriTableField
              title="Redirect URIs"
              description="Allowed callback destinations after authorization."
              values={form.redirectUris}
              required
              onAdd={() => appendListItem("redirectUris")}
              onChange={(index, value) =>
                updateListItem("redirectUris", index, value)
              }
              onRemove={(index) => removeListItem("redirectUris", index)}
            />

            <UriTableField
              title="Post logout redirect URIs"
              description="Allowed destinations after an SSO session ends."
              values={form.postLogoutRedirectUris}
              onAdd={() => appendListItem("postLogoutRedirectUris")}
              onChange={(index, value) =>
                updateListItem("postLogoutRedirectUris", index, value)
              }
              onRemove={(index) =>
                removeListItem("postLogoutRedirectUris", index)
              }
            />
          </div>

          <Card className="xl:sticky xl:top-6">
            <CardHeader>
              <CardTitle>OAuth configuration</CardTitle>
              <CardDescription>
                Protocol capabilities and client security behavior.
              </CardDescription>
            </CardHeader>
            <CardContent className="gap-5">
              <MultiSelectField
                label="Scopes"
                placeholder="Select scopes"
                options={scopeOptions}
                value={form.scopes}
                onChange={(value) => update("scopes", value)}
              />
              <MultiSelectField
                label="Machine scopes (master only)"
                placeholder="No machine access"
                options={scopeOptions}
                value={form.clientCredentialsScopes}
                onChange={(value) => update("clientCredentialsScopes", value)}
              />
              <p className="text-sm text-muted-foreground">
                Use a separate client for each environment. Machine scopes
                require a confidential client and master approval.
              </p>
              <MultiSelectField
                label="Grant types"
                placeholder="Select grant types"
                options={grantTypeOptions}
                optionLabels={grantTypeLabels}
                value={form.grantTypes}
                onChange={(value) => update("grantTypes", value)}
              />
              <MultiSelectField
                label="Response types"
                placeholder="Select response types"
                options={responseTypeOptions}
                optionLabels={responseTypeLabels}
                value={form.responseTypes}
                onChange={(value) => update("responseTypes", value)}
              />
              <TextField label="Token endpoint auth method">
                <Select
                  items={tokenEndpointAuthMethodOptions}
                  value={form.tokenEndpointAuthMethod}
                  onValueChange={(value) => {
                    if (value !== "none" && value !== "client_secret_basic")
                      return;
                    update("tokenEndpointAuthMethod", value);
                    update("public", value === "none");
                  }}
                  disabled={Boolean(application)}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      {tokenEndpointAuthMethodOptions
                        .filter(
                          ({ value }) =>
                            value !== "client_secret_post" ||
                            application?.tokenEndpointAuthMethod === value,
                        )
                        .map(({ value, label }) => (
                          <SelectItem key={value} value={value}>
                            {label}
                          </SelectItem>
                        ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </TextField>

              <div className="grid gap-3 pt-1">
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
                ).map(([key, label, description]) => (
                  <Label
                    key={key}
                    className="flex items-start gap-3 rounded-lg border p-3 font-normal"
                  >
                    <Checkbox
                      className="mt-0.5"
                      checked={form[key]}
                      onCheckedChange={(checked) =>
                        update(key, Boolean(checked))
                      }
                      disabled={
                        key === "public" ||
                        (Boolean(application) && key === "requirePKCE")
                      }
                    />
                    <span className="grid gap-1">
                      <span className="font-medium">{label}</span>
                      <span className="text-xs leading-relaxed text-muted-foreground">
                        {description}
                      </span>
                    </span>
                  </Label>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </form>
    </div>
  );
}
