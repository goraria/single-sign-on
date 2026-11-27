"use client";

import { Modal } from "@/components/element/modal";
import { useState } from "react";
import { Badge } from "@gorth-com/primitive/custom/badge";
import { Button } from "@gorth-com/primitive/custom/button";
import { Input } from "@gorth-com/primitive/default/input";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@gorth-com/primitive/default/card";
import {
  Item,
  ItemActions,
  ItemContent,
  ItemTitle,
} from "@gorth-com/primitive/default/item";
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from "@gorth-com/primitive/default/table";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@gorth-com/primitive/custom/tabs";
import {
  InputGroup,
  InputGroupInput,
  InputGroupAddon,
} from "@gorth-com/primitive/default/input-group";
import {
  Search,
  Plus,
  RotateCw,
  Trash2,
  Rows3,
  Grid3X3,
} from "@gorth-com/primitive/cores/lucide";
import { Spinner } from "@gorth-com/primitive/default/spinner";
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@gorth-com/primitive/default/field";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@gorth-com/primitive/default/dialog";
import { oauthScopeNameSchema } from "@/schemas/oauth-registry";
import { oidcScopes, getOAuthScopeGroups } from "@/utils/oauth";

import {
  useOAuthScopeRegistryQuery,
  usePublishOAuthScopeMutation,
} from "@/queries/admin";
import { Separator } from "@gorth-com/primitive/default/separator";

export function OAuthScopes({ canPublish }: { canPublish: boolean }) {
  const registry = useOAuthScopeRegistryQuery();
  const [publish, result] = usePublishOAuthScopeMutation();
  const [draft, setDraft] = useState<string[]>([]);
  const [removed, setRemoved] = useState<string[]>([]);
  const [search, setSearch] = useState("");
  const [adding, setAdding] = useState(false);
  const [scopeName, setScopeName] = useState("");
  const [validationError, setValidationError] = useState("");
  const latest = registry.data?.revisions[0];
  const scopes = [...new Set([...(latest?.scopes ?? []), ...draft])]
    .filter((scope) => !removed.includes(scope))
    .sort();
  const changed =
    draft.some((scope) => !latest?.scopes.includes(scope)) ||
    removed.some((scope) => latest?.scopes.includes(scope));
  const query = search.trim().toLowerCase();
  const rows = scopes.filter((scope) => scope.toLowerCase().includes(query));
  const busy = registry.isLoading || result.isLoading;
  const removeScope = (scope: string) => {
    setDraft((current) => current.filter((value) => value !== scope));
    if (latest?.scopes.includes(scope))
      setRemoved((current) => [...new Set([...current, scope])]);
  };
  const groups = (scope: string) => (
    <div className="flex flex-wrap items-center gap-1">
      {getOAuthScopeGroups(scope).map((group, index) => (
        <Badge
          key={index}
          variant="outline"
          className="h-auto max-w-full wrap-anywhere whitespace-normal"
        >
          {group}
        </Badge>
      ))}
    </div>
  );
  const action = (scope: string) =>
    canPublish ? (
      <Modal
        title="Delete scope?"
        description={`Remove ${scope} from the draft. The change takes effect when you publish the next revision.`}
        variant="alert"
        confirmLabel="Delete"
        onConfirm={() => removeScope(scope)}
        trigger={
          <Button
            type="button"
            variant="destructive"
            size="icon"
            aria-label={`Delete scope ${scope}`}
            disabled={busy || oidcScopes.some((value) => value === scope)}
            title={
              oidcScopes.some((value) => value === scope)
                ? "Required OIDC scope"
                : "Remove from next revision"
            }
          >
            <Trash2 />
          </Button>
        }
      />
    ) : null;
  return (
    <div className="flex flex-col gap-4">
      <Tabs defaultValue="list">
        <Card className="flex flex-col gap-0">
          <CardHeader className="flex flex-col pb-6 gap-2 xl:flex-row xl:items-center xl:justify-between">
            <div className="min-w-0">
              <CardTitle>OAuth scope registry</CardTitle>
              <CardDescription>
                Active revision: {registry.data?.active.revision ?? "…"}. Latest
                published revision: {latest?.revision ?? "…"}.
              </CardDescription>
            </div>
            <div className="flex flex-wrap items-center justify-end gap-2">
              <InputGroup className="w-64">
                <InputGroupInput
                  aria-label="Search scopes"
                  placeholder="Search scopes..."
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                />
                <InputGroupAddon>
                  <Search />
                </InputGroupAddon>
              </InputGroup>
              {canPublish && (
                <Button
                  disabled={
                    !latest || busy || Boolean(registry.error) || !changed
                  }
                  onClick={() => {
                    if (!latest) return;
                    void publish({ baseRevision: latest.revision, scopes })
                      .unwrap()
                      .then(async () => {
                        await registry.refetch();
                        setDraft([]);
                        setRemoved([]);
                      })
                      .catch(() => undefined);
                  }}
                >
                  Publish next revision
                </Button>
              )}
              <Button
                variant="outline"
                disabled={busy}
                onClick={() => {
                  void registry.refetch();
                }}
              >
                <RotateCw data-icon="inline-start" />
                Reload
              </Button>
              {canPublish && (
                <Button
                  disabled={!latest || busy}
                  onClick={() => {
                    setScopeName("");
                    setValidationError("");
                    setAdding(true);
                  }}
                >
                  <Plus data-icon="inline-start" />
                  Add scope
                </Button>
              )}
              <TabsList aria-label="Scope layout">
                <TabsTrigger
                  value="list"
                  className="size-9 p-0 has-[>svg]:px-0"
                  aria-label="List view"
                >
                  <Rows3 />
                </TabsTrigger>
                <TabsTrigger
                  value="grid"
                  className="size-9 p-0 has-[>svg]:px-0"
                  aria-label="Grid view"
                >
                  <Grid3X3 />
                </TabsTrigger>
              </TabsList>
            </div>
          </CardHeader>
          <Separator />
          <CardContent className="p-0">
            {registry.isLoading ? (
              <div
                className="flex h-14 items-center justify-center"
                role="status"
              >
                <Spinner />
                <span className="sr-only">Loading scopes</span>
              </div>
            ) : (
              <>
                <TabsContent value="list" className="p-0">
                  <Table className="table-fixed">
                    <colgroup>
                      <col />
                      <col style={{ width: "clamp(10rem, 30%, 18rem)" }} />
                      <col style={{ width: 88 }} />
                    </colgroup>
                    <TableHeader>
                      <TableRow className="h-14">
                        <TableHead className="h-14 px-6">Scope</TableHead>
                        <TableHead className="h-14 px-6">Group</TableHead>
                        <TableHead className="h-14 px-6">
                          <span className="sr-only">Actions</span>
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {rows.map((scope) => (
                        <TableRow key={scope} className="h-14">
                          <TableCell className="h-14 px-6">
                            <span className="block truncate" title={scope}>
                              {scope}
                            </span>
                          </TableCell>
                          <TableCell className="h-14 px-6">
                            {groups(scope)}
                          </TableCell>
                          <TableCell className="h-14 px-6 text-right">
                            {action(scope)}
                          </TableCell>
                        </TableRow>
                      ))}
                      {!rows.length && (
                        <TableRow className="h-14">
                          <TableCell colSpan={3} className="px-6 text-center">
                            No scopes found.
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </TabsContent>
                <TabsContent value="grid" className="@container p-6">
                  <div className="grid gap-4 @lg:grid-cols-2 @3xl:grid-cols-3 @5xl:grid-cols-4">
                    {rows.map((scope) => (
                      <Item key={scope} variant="outline" className="p-4">
                        <ItemContent className="min-w-0">
                          <ItemTitle className="break-all">{scope}</ItemTitle>
                          {scope.includes(":") && groups(scope)}
                        </ItemContent>
                        {canPublish && (
                          <ItemActions>{action(scope)}</ItemActions>
                        )}
                      </Item>
                    ))}
                    {!rows.length && (
                      <p className="col-span-full py-4 text-center">
                        No scopes found.
                      </p>
                    )}
                  </div>
                </TabsContent>
              </>
            )}
          </CardContent>
        </Card>
      </Tabs>
      <p className="text-sm text-muted-foreground">
        Additions and deletions are saved only when you publish the next
        revision. Required OIDC scopes and scopes still referenced by clients,
        resources or grants cannot be deleted. SSO automatically uses the
        latest published revision.
      </p>
      <Dialog open={adding} onOpenChange={setAdding}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Add scope</DialogTitle>
            <DialogDescription>
              Add a scope to the draft, then publish the next revision to save
              it.
            </DialogDescription>
          </DialogHeader>
          <form
            id="add-oauth-scope"
            onSubmit={(event) => {
              event.preventDefault();
              if (!canPublish || !latest || result.isLoading) return;
              const parsed = oauthScopeNameSchema.safeParse(scopeName.trim());
              if (!parsed.success) {
                setValidationError(
                  "Use 1–128 characters without spaces, double quotes or backslashes.",
                );
                return;
              }
              if (scopes.includes(parsed.data)) {
                setValidationError("This scope already exists.");
                return;
              }
              if (scopes.length >= 512) {
                setValidationError("The registry supports at most 512 scopes.");
                return;
              }
              setDraft((current) => [...current, parsed.data]);
              setRemoved((current) =>
                current.filter((scope) => scope !== parsed.data),
              );
              setAdding(false);
            }}
          >
            <FieldGroup>
              <Field data-invalid={Boolean(validationError)}>
                <FieldLabel htmlFor="oauth-scope-name">Scope</FieldLabel>
                <Input
                  id="oauth-scope-name"
                  value={scopeName}
                  onChange={(event) => {
                    setScopeName(event.target.value);
                    setValidationError("");
                  }}
                  maxLength={128}
                  placeholder="chat:read"
                  aria-invalid={Boolean(validationError)}
                  aria-describedby={
                    validationError ? "oauth-scope-error" : undefined
                  }
                  autoFocus
                />
                {validationError && (
                  <FieldError id="oauth-scope-error">
                    {validationError}
                  </FieldError>
                )}
              </Field>
            </FieldGroup>
          </form>
          <DialogFooter>
            <DialogClose render={<Button variant="outline">Cancel</Button>} />
            <Button
              type="submit"
              form="add-oauth-scope"
              disabled={!scopeName.trim() || !canPublish || result.isLoading}
            >
              Add scope
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
