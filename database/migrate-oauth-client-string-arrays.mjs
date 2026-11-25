import nextEnv from "@next/env"
import pg from "@gorth-com/structure/cores/pg"
import { readFile } from "node:fs/promises"

nextEnv.loadEnvConfig(process.cwd())
const { databaseUrl } = await import("../utils/environment.ts")
if (!databaseUrl) throw new Error("DATABASE_URL is required")
const pool = new pg.Pool({
    connectionString: databaseUrl,
    max: 1,
    connectionTimeoutMillis: 15000,
})
let connection
try {
    connection = await pool.connect()
    await connection.query("BEGIN")
    await connection.query("SET LOCAL lock_timeout='5s'")
    await connection.query("SET LOCAL statement_timeout='30s'")
    await connection.query(
        "SELECT pg_advisory_xact_lock(hashtext('sso-oauth-client-string-arrays'))"
    )
    await connection.query(
        "LOCK TABLE public.oauth_client IN ACCESS EXCLUSIVE MODE"
    )
    const fingerprint = async () =>
        (
            await connection.query(
                "SELECT count(*)::int count, md5(coalesce(string_agg(to_jsonb(t)::text,'' ORDER BY id),'')) digest FROM public.oauth_client t"
            )
        ).rows[0]
    const before = await fingerprint()
    const source = await readFile(
        new URL(
            "migrations/20261113-oauth-client-string-arrays.sql",
            import.meta.url
        ),
        "utf8"
    )
    await connection.query(source)
    // Repeating must be harmless after the enums have been removed.
    await connection.query(source)
    const after = await fingerprint()
    if (JSON.stringify(before) !== JSON.stringify(after))
        throw new Error("oauth_client_data_changed")
    const columns = (
        await connection.query(
            "SELECT attname, format_type(atttypid,atttypmod) type FROM pg_attribute WHERE attrelid='public.oauth_client'::regclass AND attname IN ('grant_types','response_types') AND NOT attisdropped ORDER BY attname"
        )
    ).rows
    if (
        columns.length !== 2 ||
        columns.some((column) => column.type !== "text[]")
    )
        throw new Error("oauth_client_array_type_mismatch")
    // Prove storage accepts string[] beyond the former enum, without changing data.
    await connection.query("SAVEPOINT storage_probe")
    await connection.query(
        "UPDATE public.oauth_client SET grant_types=ARRAY['urn:gorth:test:grant']::text[], response_types=ARRAY['test-response']::text[] WHERE id=(SELECT id FROM public.oauth_client ORDER BY id LIMIT 1)"
    )
    await connection.query("ROLLBACK TO SAVEPOINT storage_probe")
    if (JSON.stringify(before) !== JSON.stringify(await fingerprint()))
        throw new Error("oauth_client_probe_data_changed")
    const applied = process.argv.includes("--apply")
    await connection.query(applied ? "COMMIT" : "ROLLBACK")
    console.log(
        JSON.stringify({
            migration: "oauth-client-string-arrays",
            applied,
            preservedRows: after.count,
            columns,
        })
    )
} catch (error) {
    if (connection) await connection.query("ROLLBACK").catch(() => undefined)
    console.error(
        JSON.stringify({
            error: /^[a-z_]+$/.test(error?.message ?? "")
                ? error.message
                : "oauth_client_array_migration_failed",
            code: error?.code,
        })
    )
    process.exitCode = 1
} finally {
    connection?.release()
    await pool.end()
}
