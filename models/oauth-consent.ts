import { and, count, countDistinct, desc, eq, ilike, or, sql } from "drizzle-orm"
import { database } from "@/database"
import { oauthAccessToken, oauthClient, oauthConsent, oauthRefreshToken, user } from "@/database/schema"
import { rawCreateServiceError } from "@/models/index"
import { adminConsentSelection, type AdminConsentQuery } from "@/schemas/admin-security"

export async function rawListOAuthConsentsManagement(options: AdminConsentQuery) {
  const where = and(
    options.userId ? eq(oauthConsent.userId, options.userId) : undefined,
    options.clientId ? eq(oauthConsent.clientId, options.clientId) : undefined,
    options.search
      ? or(
          ilike(user.name, `%${options.search}%`),
          ilike(user.email, `%${options.search}%`),
          ilike(oauthClient.name, `%${options.search}%`),
          ilike(oauthConsent.clientId, `%${options.search}%`)
        )
      : undefined
  )
  const [items, totals] = await Promise.all([
    database
      .select(adminConsentSelection)
      .from(oauthConsent)
      .leftJoin(oauthClient, eq(oauthConsent.clientId, oauthClient.clientId))
      .leftJoin(user, eq(oauthConsent.userId, user.id))
      .where(where)
      .orderBy(desc(oauthConsent.updatedAt), desc(oauthConsent.id))
      .limit(options.limit)
      .offset((options.page - 1) * options.limit),
    database
      .select({
        total: count(),
        users: countDistinct(oauthConsent.userId),
        clients: countDistinct(oauthConsent.clientId),
        multipleScopes: count(sql`case when cardinality(${oauthConsent.scopes}) > 1 then 1 end`),
      })
      .from(oauthConsent)
      .leftJoin(oauthClient, eq(oauthConsent.clientId, oauthClient.clientId))
      .leftJoin(user, eq(oauthConsent.userId, user.id))
      .where(where),
  ])
  return {
    items,
    ...totals[0],
    page: options.page,
    limit: options.limit,
  }
}

// Better Auth 1.7.7 has no admin consent/grant revocation endpoint.
// Revoke the complete user/client grant, not just the visible resource-specific row.
export async function rawRevokeOAuthConsentManagement(id: string) {
  return database.transaction(async (tx) => {
    const [target] = await tx
      .select({ userId: oauthConsent.userId, clientId: oauthConsent.clientId })
      .from(oauthConsent)
      .where(eq(oauthConsent.id, id))
      .limit(1)
      .for("update")
    if (!target) throw rawCreateServiceError("oauth_consent_not_found", 404)
    if (!target.userId)
      throw rawCreateServiceError("consent_without_user_cannot_revoke_grant", 409)
    const revoked = new Date()
    await tx
      .update(oauthRefreshToken)
      .set({
        revoked,
        rotationReplayResponse: null,
        rotationReplayExpiresAt: null,
      })
      .where(
        and(
          eq(oauthRefreshToken.userId, target.userId),
          eq(oauthRefreshToken.clientId, target.clientId)
        )
      )
    await tx
      .update(oauthAccessToken)
      .set({ revoked })
      .where(
        and(
          eq(oauthAccessToken.userId, target.userId),
          eq(oauthAccessToken.clientId, target.clientId)
        )
      )
    await tx
      .delete(oauthConsent)
      .where(
        and(
          eq(oauthConsent.userId, target.userId),
          eq(oauthConsent.clientId, target.clientId)
        )
      )
    return {
      id,
      userId: target.userId,
      clientId: target.clientId,
      jwtAccessTokensValidUntilExpiry: true,
    }
  })
}
