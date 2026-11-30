import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import postgres from "postgres";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const migrationsDir = path.join(root, "drizzle", "migrations");

const databaseUrl =
  process.env.DATABASE_URL ||
  process.env.LOVABLE_DB_MIGRATION_URL ||
  process.env.SUPABASE_DB_URL;

if (!databaseUrl) {
  console.error(`Missing database URL.

Set one of these in .env (or the shell):
  DATABASE_URL
  LOVABLE_DB_MIGRATION_URL
  SUPABASE_DB_URL

Use the Postgres connection string from Supabase → Project Settings → Database.
Example:
  postgresql://postgres.[project-ref]:[password]@aws-0-[region].pooler.supabase.com:6543/postgres
`);
  process.exit(1);
}

const sql = postgres(databaseUrl, {
  max: 1,
  prepare: false,
  ssl: "require",
});

async function ensureMigrationsTable() {
  await sql`
    CREATE TABLE IF NOT EXISTS public.__ministry_migrations (
      id text PRIMARY KEY,
      applied_at timestamptz NOT NULL DEFAULT now()
    )
  `;
}

async function listMigrationFiles() {
  const entries = await readdir(migrationsDir);
  return entries
    .filter((name) => name.endsWith(".sql"))
    .sort((a, b) => a.localeCompare(b));
}

async function alreadyApplied(id) {
  const rows = await sql`
    SELECT id FROM public.__ministry_migrations WHERE id = ${id} LIMIT 1
  `;
  return rows.length > 0;
}

async function applyMigration(fileName) {
  const id = fileName.replace(/\.sql$/i, "");
  if (await alreadyApplied(id)) {
    console.log(`skip  ${fileName}`);
    return;
  }

  const filePath = path.join(migrationsDir, fileName);
  const body = await readFile(filePath, "utf8");
  // drizzle-kit sometimes inserts statement breakpoints
  const statements = body
    .split(/-->\s*statement-breakpoint/g)
    .map((part) => part.trim())
    .filter(Boolean);

  console.log(`apply ${fileName}`);
  await sql.begin(async (tx) => {
    for (const statement of statements) {
      await tx.unsafe(statement);
    }
    await tx`
      INSERT INTO public.__ministry_migrations (id) VALUES (${id})
    `;
  });
}

try {
  await ensureMigrationsTable();
  const files = await listMigrationFiles();
  if (files.length === 0) {
    console.error(`No .sql files found in ${migrationsDir}`);
    process.exit(1);
  }
  for (const file of files) {
    await applyMigration(file);
  }
  console.log("Database migrations are up to date.");
} catch (error) {
  const message = error instanceof Error ? error.message : String(error);
  console.error("Migration failed:", message);
  if (/ENOTFOUND|ECONNREFUSED|ECONNRESET|aggregate error/i.test(message)) {
    console.error(`
The direct db.*.supabase.co host often fails on local networks (IPv6).
Use the pooler connection string instead:

  Supabase → Project Settings → Database → Connection string
  Choose "Session" or "Transaction" pooler (port 6543)

Example:
  DATABASE_URL="postgresql://postgres.YOUR_REF:[PASSWORD]@aws-0-[REGION].pooler.supabase.com:6543/postgres"
`);
  }
  process.exitCode = 1;
} finally {
  await sql.end({ timeout: 5 });
}
