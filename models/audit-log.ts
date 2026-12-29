import { and, count, countDistinct, desc, eq, gte, ilike, inArray, lte, or, sql } from "drizzle-orm"
import { database } from "@/database"
import { auditLog } from "@/database/schema"
import { adminAuditSelection, type AdminAuditQuery } from "@/schemas/admin-security"
import { randomUUID } from "node:crypto"
import { rawCreateServiceError } from "@/models/index"
import { type AdminAuditOperation } from "@/utils/interface"

export async function rawListAuditLogsManagement(options: AdminAuditQuery) {
  const where = and(
    options.actorUserId
      ? eq(auditLog.actorUserId, options.actorUserId)
      : undefined,
    options.outcome ? eq(auditLog.outcome, options.outcome) : undefined,
    options.resourceType
      ? inArray(auditLog.resourceType, options.resourceType)
      : undefined,
    options.from ? gte(auditLog.createdAt, new Date(options.from)) : undefined,
    options.to ? lte(auditLog.createdAt, new Date(options.to)) : undefined,
    options.search
      ? or(
          ilike(auditLog.action, `%${options.search}%`),
          ilike(auditLog.resourceId, `%${options.search}%`),
          ilike(sql`${auditLog.metadata}->>'actorName'`, `%${options.search}%`),
          ilike(sql`${auditLog.metadata}->>'actorEmail'`, `%${options.search}%`)
        )
      : undefined
  )
  // Safe projection only; existing arbitrary metadata is never exposed.
  const [items, totals] = await Promise.all([
    database
      .select(adminAuditSelection)
      .from(auditLog)
      .where(where)
      .orderBy(desc(auditLog.createdAt), desc(auditLog.id))
      .limit(options.limit)
      .offset((options.page - 1) * options.limit),
    database
      .select({
        total: count(),
        successful: count(sql`case when ${auditLog.outcome} = 'success' then 1 end`),
        failed: count(sql`case when ${auditLog.outcome} = 'failure' then 1 end`),
        actors: countDistinct(auditLog.actorUserId),
      })
      .from(auditLog)
      .where(where),
  ])
  return {
    items,
    ...totals[0],
    page: options.page,
    limit: options.limit,
  }
}

// Intentionally accept no request body, cookie, token, error message or arbitrary metadata.
export async function rawRecordAuditManagement(
  operation: AdminAuditOperation,
  outcome: "success" | "failure",
  phase: "requested" | "completed",
  status?: number
) {
  try {
    await database.insert(auditLog).values({
      actorUserId: operation.actor.id,
      action: operation.action,
      resourceType: operation.resourceType,
      resourceId: operation.resourceId ?? null,
      outcome,
      metadata: {
        actorName: operation.actor.name ?? null,
        actorEmail: operation.actor.email ?? null,
        requestId: operation.requestId,
        phase,
        ...(operation.subjectUserId
          ? { subjectUserId: operation.subjectUserId }
          : {}),
        ...(operation.clientId ? { clientId: operation.clientId } : {}),
        ...(status === undefined ? {} : { status }),
      },
    })
  } catch {
    throw rawCreateServiceError("audit_storage_unavailable", 503)
  }
}

export function rawNewAuditRequestId() {
  return randomUUID()
}
