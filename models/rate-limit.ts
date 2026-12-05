import { and, eq, gt, sql } from "drizzle-orm";
import type { Store } from "@gorth-com/principle/cores/hono/rate-limiter";
import { database } from "@/database";
import { rateLimit } from "@/database/schema";

const quota = { count: rateLimit.count, lastRequest: rateLimit.lastRequest };

export class DatabaseRateLimitStore implements Store {
  readonly localKeys = false;
  readonly prefix = "hono:";
  private windowMs = 60_000;

  init(options: { windowMs: number }) {
    this.windowMs = options.windowMs;
  }

  async get(key: string) {
    const [row] = await database.select(quota).from(rateLimit)
      .where(and(
        eq(rateLimit.key, this.toKey(key)),
        gt(rateLimit.lastRequest, Date.now() - this.windowMs),
      ))
      .limit(1);
    return row && {
      totalHits: Number(row.count),
      resetTime: new Date(Number(row.lastRequest) + this.windowMs),
    };
  }

  async increment(key: string) {
    const now = Date.now();
    const cutoff = now - this.windowMs;
    const [row] = await database.insert(rateLimit)
      .values({ key: this.toKey(key), count: 1, lastRequest: now })
      .onConflictDoUpdate({
        target: rateLimit.key,
        set: {
          count: sql`case when ${rateLimit.lastRequest} <= ${cutoff} then 1 else ${rateLimit.count} + 1 end`,
          lastRequest: sql`case when ${rateLimit.lastRequest} <= ${cutoff} then ${now} else ${rateLimit.lastRequest} end`,
        },
      })
      .returning(quota);
    if (!row) throw new Error("rate_limit_increment_failed");
    return {
      totalHits: Number(row.count),
      resetTime: new Date(Number(row.lastRequest) + this.windowMs),
    };
  }

  async decrement(key: string) {
    await database.update(rateLimit)
      .set({ count: sql`greatest(${rateLimit.count} - 1, 0)` })
      .where(eq(rateLimit.key, this.toKey(key)));
  }

  async resetKey(key: string) {
    await database.delete(rateLimit).where(eq(rateLimit.key, this.toKey(key)));
  }

  private toKey(key: string) {
    return `${this.prefix}${key}`;
  }
}
