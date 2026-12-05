import "server-only"
import { arrayOverlaps, desc, exists, isNull, or, sql } from "drizzle-orm"
import { database } from "@/database"
import { oauthAccessToken, oauthClient, oauthConsent, oauthRefreshToken, oauthResource, oauthScopeRevision } from "@/database/schema"
import {
  oauthScopePublicationSchema,
  type OAuthScopePublication,
} from "@/schemas/oauth-registry"
import { rawCreateServiceError } from "@/models/index"
import { oidcScopes } from "@/utils/oauth"

export async function rawLoadOAuthScopeRevision() {
  const [row] = await database
    .select()
    .from(oauthScopeRevision)
    .orderBy(desc(oauthScopeRevision.revision))
    .limit(1)
  return parseScopeRevision(row)
}

function parseScopeRevision(row: typeof oauthScopeRevision.$inferSelect | undefined) {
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
  return { active: parseScopeRevision(revisions[0]), revisions }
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
      const [references] = await tx.select({ used: or(
        exists(tx.select({ id: oauthClient.id }).from(oauthClient).where(or(
          arrayOverlaps(oauthClient.scopes, removed),
          arrayOverlaps(oauthClient.clientCredentialsScopes, removed),
        ))),
        exists(tx.select({ id: oauthResource.id }).from(oauthResource).where(arrayOverlaps(oauthResource.allowedScopes, removed))),
        exists(tx.select({ id: oauthAccessToken.id }).from(oauthAccessToken).where(arrayOverlaps(oauthAccessToken.scopes, removed))),
        exists(tx.select({ id: oauthRefreshToken.id }).from(oauthRefreshToken).where(arrayOverlaps(oauthRefreshToken.scopes, removed))),
        exists(tx.select({ id: oauthConsent.id }).from(oauthConsent).where(arrayOverlaps(oauthConsent.scopes, removed))),
      )! }).from(sql`(values (1)) as scope_check(value)`)
      if (!references || references.used)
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
