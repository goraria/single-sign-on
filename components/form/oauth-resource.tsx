"use client";

import { useForm, useStore } from "@gorth-com/primitive/cores/tanstack/form";
import { oauthResourceFormSchema } from "@/schemas/oauth-resource-form";

import { useState } from "react";
import Link from "next/link";
import { Modal } from "@/components/element/modal";
import { useRouter } from "next/navigation";
import { Button } from "@gorth-com/primitive/custom/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@gorth-com/primitive/default/card";
import { Checkbox } from "@gorth-com/primitive/default/checkbox";
import { Label } from "@gorth-com/primitive/default/label";
import { StatusInput as Input } from "@gorth-com/primitive/custom/input-status";
import {
  Field,
  FieldError,
  FieldGroup,
} from "@gorth-com/primitive/default/field";
import { Info } from "@gorth-com/primitive/cores/lucide";
import { cn } from "@gorth-com/primitive/cores/cn";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@gorth-com/primitive/custom/tooltip";
import {
  Select,
  SelectGroup,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@gorth-com/primitive/custom/select";
import { LoadingScreen } from "@/components/shared/loading";
import { PlatformApplicationsTable } from "@/features/admin/oauth/resource/platform-application";
import {
  useOAuthScopeRegistryQuery,
  useOAuthResourceQuery,
  useCreateOAuthResourceMutation,
  useUpdateOAuthResourceMutation,
  useDeleteOAuthResourceMutation,
} from "@/queries/admin";

import { oauthAdminPaths } from "@/utils/constant";
import { oauthSigningAlgorithms } from "@/utils/oauth";
import {
  toOAuthResourceFormState,
  toOAuthResourcePayload,
} from "@/utils/formatter";
import {
  TextAreaField,
  TextField,
  MultiSelectField,
} from "@/components/admin/oauth-fields";
import type { OAuthResource, OAuthResourceFormState } from "@/utils/interface";
import { signingAlgorithmOptions, oauthEnvironmentOptions } from "@/utils/renderer";


function ResourceHelp({
  label,
  children,
}: {
  label: string;
  children: string;
}) {
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <button
            type="button"
            aria-label={`About ${label}`}
            className="inline-flex shrink-0 text-muted-foreground"
          />
        }
      >
        <Info className="size-4" aria-hidden="true" />
      </TooltipTrigger>
      <TooltipContent className="max-w-xs">{children}</TooltipContent>
    </Tooltip>
  );
}


export function OAuthResourceEditor({ id }: { id: string }) {
  const resourceQuery = useOAuthResourceQuery(id);
  if (resourceQuery.isLoading) return <LoadingScreen />;
  if (!resourceQuery.data)
    return <Link href={oauthAdminPaths.resource}>Back to OAuth resources</Link>;
  return (
    <OAuthResourceForm
      key={resourceQuery.data.id}
      resource={resourceQuery.data}
    />
  );
}

export function OAuthResourceForm({ resource }: { resource?: OAuthResource }) {
  const registry = useOAuthScopeRegistryQuery();
  const scopeOptions = registry.data?.active.scopes ?? [];
  const router = useRouter();
  const formApi = useForm({
    defaultValues: toOAuthResourceFormState(resource),
    validators: { onSubmit: oauthResourceFormSchema },
    onSubmit: async ({ value }) => submit(value),
  });
  const form = useStore(formApi.store, (state) => state.values);
  const [createResource, createResult] = useCreateOAuthResourceMutation();
  const [updateResource, updateResult] = useUpdateOAuthResourceMutation();
  const saving = createResult.isLoading || updateResult.isLoading;
  const [deleteResource] = useDeleteOAuthResourceMutation();
  const [deleting, setDeleting] = useState(false);

  async function remove() {
    if (!resource || deleting) return;
    setDeleting(true);
    try {
      await deleteResource(resource.id).unwrap();
      router.replace(oauthAdminPaths.resource);
    } catch {
      setDeleting(false);
    }
  }

  async function submit(form: OAuthResourceFormState) {
    if (saving) return;
    try {
      const payload = toOAuthResourcePayload(form);
      const saved = resource
        ? await updateResource({ id: resource.id, payload }).unwrap()
        : await createResource(payload).unwrap();
      router.replace(`${oauthAdminPaths.resource}/edit/${saved.id}`);
      router.refresh();
    } catch {
      // Caller exposes the normalized error through the mutation result.
    }
  }

  if (deleting) return <LoadingScreen />;

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        void formApi.handleSubmit();
      }}
    >
      <FieldGroup className="grid gap-4">
        <div className="flex flex-wrap justify-end gap-2">
          <Button
            type="button"
            variant="secondary"
            onClick={() => router.push(oauthAdminPaths.resource)}
          >
            Cancel
          </Button>
          {resource && (
            <Modal
              title="Delete OAuth resource?"
              description={`Delete ${resource.name} (${resource.identifier})? Client links will be removed. Existing JWTs may remain valid until expiry.`}
              variant="alert"
              confirmLabel="Delete"
              onConfirm={() => void remove()}
              trigger={
                <Button type="button" variant="destructive" disabled={saving}>
                  Delete
                </Button>
              }
            />
          )}
          <Button type="submit" disabled={saving}>
            {saving
              ? "Saving..."
              : resource
                ? "Save changes"
                : "Create resource"}
          </Button>
        </div>
        <TooltipProvider>
          <div
            className={cn(
              "grid items-start gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]",
              resource && "xl:grid-rows-[auto_1fr]",
            )}
          >
            <Card>
              <CardHeader>
                <CardTitle>Resource details</CardTitle>
              </CardHeader>
              <CardContent className="grid gap-4 sm:grid-cols-2">
                <formApi.Field name="name">
                  {(field) => (
                    <TextField
                      fieldErrors={
                        (field.state.meta.isBlurred || field.state.meta.errorMap.onSubmit !== undefined)
                          ? field.state.meta.errors
                          : undefined
                      }
                      label="Name"
                      id="resource-name"
                    >
                      <Input
                        id="resource-name"
                        name={field.name}
                        onBlur={field.handleBlur}
                        aria-invalid={(field.state.meta.isBlurred || field.state.meta.errorMap.onSubmit !== undefined) && !field.state.meta.isValid}
                        value={field.state.value}
                        required
                        maxLength={255}
                        onChange={(event) =>
                          field.handleChange(event.target.value)
                        }
                      />
                    </TextField>
                  )}
                </formApi.Field>
                <formApi.Field name="application">
                  {(field) => (
                    <TextField
                      fieldErrors={
                        (field.state.meta.isBlurred || field.state.meta.errorMap.onSubmit !== undefined)
                          ? field.state.meta.errors
                          : undefined
                      }
                      label="Directory application key"
                      id="resource-application"
                      help={
                        <ResourceHelp label="directory application key">
                          Services use this key to find the resource in SSO.
                          Changing it affects routing and leaves client
                          permissions as configured.
                        </ResourceHelp>
                      }
                    >
                      <Input
                        id="resource-application"
                        name={field.name}
                        onBlur={field.handleBlur}
                        aria-invalid={(field.state.meta.isBlurred || field.state.meta.errorMap.onSubmit !== undefined) && !field.state.meta.isValid}
                        value={field.state.value}
                        maxLength={64}
                        placeholder="shared-payment-gateway"
                        onChange={(event) =>
                          field.handleChange(event.target.value)
                        }
                      />
                    </TextField>
                  )}
                </formApi.Field>
                <div className="grid gap-4 sm:col-span-2 sm:grid-cols-4">
                  <div className="min-w-0 sm:col-span-3">
                    <formApi.Field name="identifier">
                      {(field) => (
                        <TextField
                          fieldErrors={
                            (field.state.meta.isBlurred || field.state.meta.errorMap.onSubmit !== undefined)
                              ? field.state.meta.errors
                              : undefined
                          }
                          label="Audience / resource identifier"
                          id="resource-identifier"
                          help={
                            <ResourceHelp label="audience">
                              Apps must request this exact identifier. It is
                              fixed once the resource is created.
                            </ResourceHelp>
                          }
                        >
                          <Input
                            id="resource-identifier"
                            name={field.name}
                            onBlur={field.handleBlur}
                            aria-invalid={(field.state.meta.isBlurred || field.state.meta.errorMap.onSubmit !== undefined) && !field.state.meta.isValid}
                            type="url"
                            value={field.state.value}
                            required
                            disabled={Boolean(resource)}
                            placeholder="https://service.example.com"
                            onChange={(event) =>
                              field.handleChange(event.target.value)
                            }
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
                        id="resource-environment"
                      >
                        <Select
                          items={oauthEnvironmentOptions}
                          value={field.state.value}
                          onValueChange={(value) => {
                            if (value) field.handleChange(value);
                          }}
                        >
                          <SelectTrigger
                            id="resource-environment"
                            onBlur={field.handleBlur}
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
                </div>
                <formApi.Field name="accessTokenTtl">
                  {(field) => (
                    <TextField
                      fieldErrors={
                        (field.state.meta.isBlurred || field.state.meta.errorMap.onSubmit !== undefined)
                          ? field.state.meta.errors
                          : undefined
                      }
                      label="Access token TTL (seconds)"
                      id="resource-access-ttl"
                    >
                      <Input
                        id="resource-access-ttl"
                        name={field.name}
                        onBlur={field.handleBlur}
                        aria-invalid={(field.state.meta.isBlurred || field.state.meta.errorMap.onSubmit !== undefined) && !field.state.meta.isValid}
                        type="number"
                        min={1}
                        max={2147483647}
                        step={1}
                        value={field.state.value}
                        placeholder="Provider default"
                        onChange={(event) =>
                          field.handleChange(event.target.value)
                        }
                      />
                    </TextField>
                  )}
                </formApi.Field>
                <formApi.Field name="refreshTokenTtl">
                  {(field) => (
                    <TextField
                      fieldErrors={
                        (field.state.meta.isBlurred || field.state.meta.errorMap.onSubmit !== undefined)
                          ? field.state.meta.errors
                          : undefined
                      }
                      label="Refresh token TTL (seconds)"
                      id="resource-refresh-ttl"
                    >
                      <Input
                        id="resource-refresh-ttl"
                        name={field.name}
                        onBlur={field.handleBlur}
                        aria-invalid={(field.state.meta.isBlurred || field.state.meta.errorMap.onSubmit !== undefined) && !field.state.meta.isValid}
                        type="number"
                        min={1}
                        max={2147483647}
                        step={1}
                        value={field.state.value}
                        placeholder="Provider default"
                        onChange={(event) =>
                          field.handleChange(event.target.value)
                        }
                      />
                    </TextField>
                  )}
                </formApi.Field>
                <formApi.Field name="signingAlgorithm">
                  {(field) => (
                    <TextField
                      label="Signing algorithm"
                      id="resource-algorithm"
                      fieldErrors={field.state.meta.errors}
                    >
                      <Select
                        items={signingAlgorithmOptions}
                        value={field.state.value || "default"}
                        onValueChange={(value) =>
                          field.handleChange(
                            oauthSigningAlgorithms.find(
                              (algorithm) => algorithm === value,
                            ) ?? "",
                          )
                        }
                      >
                        <SelectTrigger
                          id="resource-algorithm"
                          onBlur={field.handleBlur}
                          className="w-full"
                        >
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectGroup>
                            {signingAlgorithmOptions.map(({ value, label }) => (
                              <SelectItem value={value} key={value}>
                                {label}
                              </SelectItem>
                            ))}
                          </SelectGroup>
                        </SelectContent>
                      </Select>
                    </TextField>
                  )}
                </formApi.Field>
                <formApi.Field name="signingKeyId">
                  {(field) => (
                    <TextField
                      fieldErrors={
                        (field.state.meta.isBlurred || field.state.meta.errorMap.onSubmit !== undefined)
                          ? field.state.meta.errors
                          : undefined
                      }
                      label="Signing key ID"
                      id="resource-key-id"
                    >
                      <Input
                        id="resource-key-id"
                        name={field.name}
                        onBlur={field.handleBlur}
                        aria-invalid={(field.state.meta.isBlurred || field.state.meta.errorMap.onSubmit !== undefined) && !field.state.meta.isValid}
                        value={field.state.value}
                        placeholder="Provider default"
                        onChange={(event) =>
                          field.handleChange(event.target.value)
                        }
                      />
                    </TextField>
                  )}
                </formApi.Field>
                <div className="sm:col-span-2">
                  <formApi.Field name="serviceKey">
                    {(field) => (
                      <TextField
                        fieldErrors={(field.state.meta.isBlurred || field.state.meta.errorMap.onSubmit !== undefined) ? field.state.meta.errors : undefined}
                        label="Service key"
                        id="resource-service-key"
                        help={
                          <ResourceHelp label="service key">
                            Set a unique key for this environment to publish the service in the directory.
                          </ResourceHelp>
                        }
                      >
                        <Input
                          id="resource-service-key"
                          name={field.name}
                          onBlur={field.handleBlur}
                          aria-invalid={(field.state.meta.isBlurred || field.state.meta.errorMap.onSubmit !== undefined) && !field.state.meta.isValid}
                          value={field.state.value}
                          maxLength={64}
                          placeholder="payment"
                          onChange={(event) => field.handleChange(event.target.value)}
                        />
                      </TextField>
                    )}
                  </formApi.Field>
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
            <Card className={cn(resource && "xl:col-start-2 xl:row-span-2 xl:row-start-1")}>
              <CardHeader>
                <CardTitle>OAuth policy</CardTitle>
                <CardDescription>
                  This form configures token policy. Service deployments,
                  storage credentials and client links are managed separately.
                </CardDescription>
              </CardHeader>
              <CardContent className="grid gap-4">
                <div className="flex items-center gap-2">
                  <formApi.Field name="restrictScopes">
                    {(field) => (
                      <Field orientation="horizontal">
                        <Checkbox
                          id="resource-restrictScopes"
                          name={field.name}
                          checked={field.state.value}
                          onBlur={field.handleBlur}
                          onCheckedChange={(checked) =>
                            field.handleChange(Boolean(checked))
                          }
                        />
                        <Label htmlFor="resource-restrictScopes">
                          Restrict allowed scopes
                        </Label>
                        <FieldError errors={field.state.meta.errors} />
                      </Field>
                    )}
                  </formApi.Field>
                  <ResourceHelp label="allowed scope restrictions">
                    An empty restricted list denies all scopes. With the
                    restriction off, provider and client policies still apply.
                  </ResourceHelp>
                </div>
                {form.restrictScopes ? (
                  <formApi.Field name="allowedScopes">
                    {(field) => (
                      <MultiSelectField
                        onBlur={field.handleBlur}
                        fieldErrors={
                          (field.state.meta.isBlurred || field.state.meta.errorMap.onSubmit !== undefined)
                            ? field.state.meta.errors
                            : undefined
                        }
                        label="Allowed scopes"
                        placeholder="Select scopes"
                        options={scopeOptions}
                        value={field.state.value}
                        onChange={(value) => field.handleChange(value)}
                      />
                    )}
                  </formApi.Field>
                ) : null}
                <formApi.Field name="dpopBoundAccessTokensRequired">
                  {(field) => (
                    <Field orientation="horizontal">
                      <Checkbox
                        id="resource-dpopBoundAccessTokensRequired"
                        name={field.name}
                        checked={field.state.value}
                        onBlur={field.handleBlur}
                        onCheckedChange={(checked) =>
                          field.handleChange(Boolean(checked))
                        }
                      />
                      <Label htmlFor="resource-dpopBoundAccessTokensRequired">
                        Require DPoP-bound access tokens
                      </Label>
                      <FieldError errors={field.state.meta.errors} />
                    </Field>
                  )}
                </formApi.Field>
                <formApi.Field name="disabled">
                  {(field) => (
                    <Field orientation="horizontal">
                      <Checkbox
                        id="resource-disabled"
                        name={field.name}
                        checked={field.state.value}
                        onBlur={field.handleBlur}
                        onCheckedChange={(checked) =>
                          field.handleChange(Boolean(checked))
                        }
                      />
                      <Label htmlFor="resource-disabled">Disabled</Label>
                      <FieldError errors={field.state.meta.errors} />
                    </Field>
                  )}
                </formApi.Field>
              </CardContent>
            </Card>
            {resource && <PlatformApplicationsTable resourceId={resource.id} />}
          </div>
        </TooltipProvider>
      </FieldGroup>
    </form>
  );
}
