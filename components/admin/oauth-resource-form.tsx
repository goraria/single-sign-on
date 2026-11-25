"use client";

import { type FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@gorth-com/primitive/custom/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@gorth-com/primitive/default/card";
import { Checkbox } from "@gorth-com/primitive/default/checkbox";
import { StatusInput as Input } from "@gorth-com/primitive/custom/input-status";
import { Label } from "@gorth-com/primitive/default/label";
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
} from "@/queries/admin";

import { oauthAdminPaths } from "@/utils/constant";
import { oauthSigningAlgorithms } from "@/utils/oauth";
import {
  toOAuthResourceFormState,
  toOAuthResourcePayload,
} from "@/utils/formatter";
import { TextField, MultiSelectField } from "@/components/admin/oauth-fields";
import type { OAuthResource, OAuthResourceFormState } from "@/utils/interface";

export function OAuthResourceEditor({ id }: { id: string }) {
  const resourceQuery = useOAuthResourceQuery(id);
  if (resourceQuery.isLoading) return <LoadingScreen />;
  if (resourceQuery.error || !resourceQuery.data)
    return (
      <div
        role="alert"
        className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive"
      >
        {resourceQuery.error?.message ?? "Resource not found"}
      </div>
    );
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
  const error = createResult.error ?? updateResult.error;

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
        <Button type="submit" disabled={saving}>
          {saving ? "Saving..." : resource ? "Save changes" : "Create resource"}
        </Button>
      </div>
      {error ? (
        <div
          role="alert"
          className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive"
        >
          {error.message}
        </div>
      ) : null}
      <div className="grid items-start gap-6 xl:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Resource details</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4">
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
            >
              <Input
                id="resource-application"
                value={form.application}
                maxLength={64}
                placeholder="shared-payment-gateway"
                onChange={(event) => update("application", event.target.value)}
              />
            </TextField>
            <p className="text-sm text-muted-foreground">
              Services resolve this resource through SSO using its directory
              key. Changing it affects routing; it does not grant client
              permissions.
            </p>
            <TextField
              label="Audience / resource identifier"
              id="resource-identifier"
            >
              <Input
                id="resource-identifier"
                type="url"
                value={form.identifier}
                required
                disabled={Boolean(resource)}
                placeholder="https://service.example.com"
                onChange={(event) => update("identifier", event.target.value)}
              />
            </TextField>
            <p className="text-sm text-muted-foreground">
              The audience cannot be renamed after creation. Apps must request
              this exact identifier to use the service.
            </p>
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
                onChange={(event) => update("signingKeyId", event.target.value)}
              />
            </TextField>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>OAuth policy</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4">
            <Label className="flex items-center gap-2">
              <Checkbox
                checked={form.restrictScopes}
                onCheckedChange={(checked) =>
                  update("restrictScopes", Boolean(checked))
                }
              />
              Restrict allowed scopes
            </Label>
            {form.restrictScopes ? (
              <MultiSelectField
                label="Allowed scopes"
                placeholder="Select scopes"
                options={scopeOptions}
                value={form.allowedScopes}
                onChange={(value) => update("allowedScopes", value)}
              />
            ) : null}
            <p className="text-sm text-muted-foreground">
              An empty restricted list denies all scopes. Turning off the
              restriction leaves scope validation to the provider and client
              policy; it does not grant access by itself.
            </p>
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
            <p className="text-sm text-muted-foreground">
              This form changes token policy only. It does not deploy a service,
              configure storage credentials or automatically link existing
              clients.
            </p>
          </CardContent>
        </Card>
      </div>
    </form>
  );
}
