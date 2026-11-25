import "server-only"
import { desc, eq, isNull, sql } from "drizzle-orm"
import { database } from "@/database"
import { oauthClient, oauthScopeRevision } from "@/database/schema"
import { oauthScopeRevision as configuredRevision } from "@/utils/environment"
import {
  oauthScopePublicationSchema,
  type OAuthScopePublication,
} from "@/schemas/oauth-registry"
import { rawCreateServiceError } from "@/models/index"
import { oidcScopes } from "@/utils/oauth"

export async function rawLoadOAuthScopeRevision() {
  if (!Number.isSafeInteger(configuredRevision) || configuredRevision < 1)
    throw rawCreateServiceError("invalid_oauth_scope_revision", 503)
  const [row] = await database
    .select()
    .from(oauthScopeRevision)
    .where(eq(oauthScopeRevision.revision, configuredRevision))
    .limit(1)
  if (!row) throw rawCreateServiceError("oauth_scope_revision_not_found", 503)
  const { scopes } = oauthScopePublicationSchema.parse({
    baseRevision: row.revision,
    scopes: row.scopes,
  })
  return { revision: row.revision, scopes }
}

export async function rawAssertSupportedOAuthScopes(scopes: string[]) {
  const active = await rawLoadOAuthScopeRevision()
  if (scopes.some((scope) => !active.scopes.includes(scope)))
    throw rawCreateServiceError("oauth_scope_not_active", 400)
}

export async function rawListOAuthScopeRevisionsManagement() {
  const revisions = await database
    .select()
    .from(oauthScopeRevision)
    .orderBy(desc(oauthScopeRevision.revision))
    .limit(50)
  return { active: await rawLoadOAuthScopeRevision(), revisions }
}

export async function rawPublishOAuthScopeRevisionManagement(
  input: OAuthScopePublication,
  actorId: string
) {
  return database.transaction(async (tx) => {
    await tx.execute(sql`SELECT pg_advisory_xact_lock(1936946031)`)
    // Serialize publication so a stale editor cannot overwrite another revision.
    const [latest] = await tx
      .select()
      .from(oauthScopeRevision)
      .orderBy(desc(oauthScopeRevision.revision))
      .limit(1)
      .for("update")
    if (!latest || latest.revision !== input.baseRevision)
      throw rawCreateServiceError("oauth_scope_revision_conflict", 409)
    const [unboundedClient] = await tx
      .select({ id: oauthClient.id })
      .from(oauthClient)
      .where(isNull(oauthClient.scopes))
      .limit(1)
    if (unboundedClient)
      throw rawCreateServiceError("oauth_client_scope_ceiling_required", 409)
    if (!oidcScopes.every((scope) => input.scopes.includes(scope)))
      throw rawCreateServiceError("oauth_scope_required", 400)
    const removed = latest.scopes.filter(
      (scope) => !input.scopes.includes(scope)
    )
    if (removed.length) {
      // Block concurrent reference writes until this publication commits.
      // Preserve previous revisions and grants; never silently strip permissions.
      await tx.execute(sql`LOCK TABLE oauth_client, oauth_resource,
        oauth_access_token, oauth_refresh_token, oauth_consent
        IN SHARE ROW EXCLUSIVE MODE`)
      const removedScopes = sql`ARRAY[${sql.join(
        removed.map((scope) => sql`${scope}`),
        sql`, `
      )}]::text[]`
      const references = await tx.execute<{ used: boolean }>(sql`
        SELECT EXISTS (
          SELECT 1 FROM oauth_client
          WHERE scopes && ${removedScopes} OR client_credentials_scopes && ${removedScopes}
          UNION ALL
          SELECT 1 FROM oauth_resource WHERE allowed_scopes && ${removedScopes}
          UNION ALL
          SELECT 1 FROM oauth_access_token WHERE scopes && ${removedScopes}
          UNION ALL
          SELECT 1 FROM oauth_refresh_token WHERE scopes && ${removedScopes}
          UNION ALL
          SELECT 1 FROM oauth_consent WHERE scopes && ${removedScopes}
        ) AS used
      `)
      if (!references.rows[0] || references.rows[0].used)
        throw rawCreateServiceError("oauth_scope_in_use", 409)
    }
    const [revision] = await tx
      .insert(oauthScopeRevision)
      .values({
        revision: latest.revision + 1,
        scopes: input.scopes,
        createdBy: actorId,
      })
      .returning()
    return revision
  })
}
