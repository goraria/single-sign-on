"use client";

import { type FormEvent, useState } from "react";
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
import { StatusInput as Input } from "@gorth-com/primitive/custom/input-status";
import { Label } from "@gorth-com/primitive/default/label";
import { Info } from "@gorth-com/primitive/cores/lucide";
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
import { LoadingScreen } from "@/features/shared/loading";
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
import { TextField, MultiSelectField } from "@/components/admin/oauth-fields";
import type { OAuthResource, OAuthResourceFormState } from "@/utils/interface";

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
  if (!resourceQuery.data) return <Link href={oauthAdminPaths.resource}>Back to OAuth resources</Link>;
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
  const [form, setForm] = useState(() => toOAuthResourceFormState(resource));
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

  function update<Key extends keyof OAuthResourceFormState>(
    key: Key,
    value: OAuthResourceFormState[Key],
  ) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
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
    <form onSubmit={submit} className="grid gap-6">
      <div className="flex flex-wrap justify-end gap-2">
        <Button
          type="button"
          variant="outline"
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
            trigger={<Button type="button" variant="destructive" disabled={saving}>Delete</Button>}
          />
        )}
        <Button type="submit" disabled={saving}>
          {saving ? "Saving..." : resource ? "Save changes" : "Create resource"}
        </Button>
      </div>
      <TooltipProvider>
        <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
          <Card>
            <CardHeader>
              <CardTitle>Resource details</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2">
              <TextField label="Name" id="resource-name">
                <Input
                  id="resource-name"
                  value={form.name}
                  required
                  maxLength={255}
                  onChange={(event) => update("name", event.target.value)}
                />
              </TextField>
              <TextField
                label="Directory application key"
                id="resource-application"
                help={
                  <ResourceHelp label="directory application key">
                    Services use this key to find the resource in SSO. Changing
                    it affects routing and leaves client permissions as
                    configured.
                  </ResourceHelp>
                }
              >
                <Input
                  id="resource-application"
                  value={form.application}
                  maxLength={64}
                  placeholder="shared-payment-gateway"
                  onChange={(event) =>
                    update("application", event.target.value)
                  }
                />
              </TextField>
              <div className="sm:col-span-2">
                <TextField
                  label="Audience / resource identifier"
                  id="resource-identifier"
                  help={
                    <ResourceHelp label="audience">
                      Apps must request this exact identifier. It is fixed once
                      the resource is created.
                    </ResourceHelp>
                  }
                >
                  <Input
                    id="resource-identifier"
                    type="url"
                    value={form.identifier}
                    required
                    disabled={Boolean(resource)}
                    placeholder="https://service.example.com"
                    onChange={(event) =>
                      update("identifier", event.target.value)
                    }
                  />
                </TextField>
              </div>
              <TextField
                label="Access token TTL (seconds)"
                id="resource-access-ttl"
              >
                <Input
                  id="resource-access-ttl"
                  type="number"
                  min={1}
                  max={2147483647}
                  step={1}
                  value={form.accessTokenTtl}
                  placeholder="Provider default"
                  onChange={(event) =>
                    update("accessTokenTtl", event.target.value)
                  }
                />
              </TextField>
              <TextField
                label="Refresh token TTL (seconds)"
                id="resource-refresh-ttl"
              >
                <Input
                  id="resource-refresh-ttl"
                  type="number"
                  min={1}
                  max={2147483647}
                  step={1}
                  value={form.refreshTokenTtl}
                  placeholder="Provider default"
                  onChange={(event) =>
                    update("refreshTokenTtl", event.target.value)
                  }
                />
              </TextField>
              <TextField label="Signing algorithm" id="resource-algorithm">
                <Select
                  value={form.signingAlgorithm || "default"}
                  onValueChange={(value) =>
                    update(
                      "signingAlgorithm",
                      oauthSigningAlgorithms.find(
                        (algorithm) => algorithm === value,
                      ) ?? "",
                    )
                  }
                >
                  <SelectTrigger id="resource-algorithm" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      <SelectItem value="default">Provider default</SelectItem>
                      {oauthSigningAlgorithms.map((algorithm) => (
                        <SelectItem key={algorithm} value={algorithm}>
                          {algorithm}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </TextField>
              <TextField label="Signing key ID" id="resource-key-id">
                <Input
                  id="resource-key-id"
                  value={form.signingKeyId}
                  placeholder="Provider default"
                  onChange={(event) =>
                    update("signingKeyId", event.target.value)
                  }
                />
              </TextField>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>OAuth policy</CardTitle>
              <CardDescription>
                This form configures token policy. Service deployments, storage
                credentials and client links are managed separately.
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4">
              <div className="flex items-center gap-2">
                <Label className="flex items-center gap-2">
                  <Checkbox
                    checked={form.restrictScopes}
                    onCheckedChange={(checked) =>
                      update("restrictScopes", Boolean(checked))
                    }
                  />
                  Restrict allowed scopes
                </Label>
                <ResourceHelp label="allowed scope restrictions">
                  An empty restricted list denies all scopes. With the
                  restriction off, provider and client policies still apply.
                </ResourceHelp>
              </div>
              {form.restrictScopes ? (
                <MultiSelectField
                  label="Allowed scopes"
                  placeholder="Select scopes"
                  options={scopeOptions}
                  value={form.allowedScopes}
                  onChange={(value) => update("allowedScopes", value)}
                />
              ) : null}
              <Label className="flex items-center gap-2">
                <Checkbox
                  checked={form.dpopBoundAccessTokensRequired}
                  onCheckedChange={(checked) =>
                    update("dpopBoundAccessTokensRequired", Boolean(checked))
                  }
                />
                Require DPoP-bound access tokens
              </Label>
              <Label className="flex items-center gap-2">
                <Checkbox
                  checked={form.disabled}
                  onCheckedChange={(checked) =>
                    update("disabled", Boolean(checked))
                  }
                />
                Disabled
              </Label>
            </CardContent>
          </Card>
        </div>
      </TooltipProvider>
    </form>
  );
}
