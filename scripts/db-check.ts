/**
 * Verifies that every table and column the admin dashboard uses exists in the
 * live Supabase database. Run with: npm run db:check
 *
 * It reads the PostgREST OpenAPI description of the database and compares it
 * with the admin resource configuration and every `.from("table")` call in
 * the app source.
 */
import fs from "node:fs";
import path from "node:path";
import { loadEnvConfig } from "@next/env";
import { ADMIN_RESOURCES } from "../lib/admin-resources";

loadEnvConfig(process.cwd());

const ROOT = process.cwd();
const SKIP_DIRS = new Set(["node_modules", ".next", ".git", "public", "private-assets", "supabase", "scripts"]);

function walk(dir: string, out: string[] = []): string[] {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (SKIP_DIRS.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, out);
    else if (/\.(ts|tsx)$/.test(entry.name)) out.push(full);
  }
  return out;
}

async function fetchLiveSchema(): Promise<Map<string, Set<string>>> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL || "";
  const key = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || "";
  if (!url || !key) {
    throw new Error(
      "Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SECRET_KEY in .env.local before running this check."
    );
  }
  const res = await fetch(`${url.replace(/\/$/, "")}/rest/v1/`, {
    headers: { apikey: key, Authorization: `Bearer ${key}` },
  });
  if (!res.ok) throw new Error(`Supabase schema request failed (${res.status})`);
  const spec = (await res.json()) as {
    definitions?: Record<string, { properties?: Record<string, unknown> }>;
  };
  return new Map(
    Object.entries(spec.definitions || {}).map(([table, definition]) => [
      table,
      new Set(Object.keys(definition.properties || {})),
    ])
  );
}

function collectTableReferences(): Map<string, Set<string>> {
  const references = new Map<string, Set<string>>();
  const add = (table: string, file: string) => {
    const set = references.get(table) ?? new Set<string>();
    set.add(file);
    references.set(table, set);
  };

  for (const file of walk(ROOT)) {
    const text = fs.readFileSync(file, "utf8");
    const relative = path.relative(ROOT, file);
    for (const match of text.matchAll(/\.from\(\s*["'`]([a-z_]+)["'`]\s*\)/g)) {
      add(match[1], relative);
    }
  }

  for (const resource of Object.values(ADMIN_RESOURCES)) {
    add(resource.table, "lib/admin-resources.ts");
  }

  return references;
}

async function main() {
  const schema = await fetchLiveSchema();
  const issues: string[] = [];

  for (const [table, files] of collectTableReferences()) {
    if (!schema.has(table)) {
      issues.push(`Missing table  ${table}  (used in ${[...files].join(", ")})`);
    }
  }

  for (const resource of Object.values(ADMIN_RESOURCES)) {
    const columns = schema.get(resource.table);
    if (!columns) continue;
    const keys = [
      ...(resource.fields === "auto" ? [] : resource.fields.map((field) => field.key)),
      ...(resource.columns === "auto" ? [] : resource.columns.map((column) => column.key)),
    ];
    for (const key of new Set(keys)) {
      // Dotted keys are joined relations, not physical columns.
      if (key.includes(".")) continue;
      if (!columns.has(key)) {
        issues.push(`Missing column ${resource.table}.${key}  (${resource.label})`);
      }
    }
  }

  if (issues.length === 0) {
    console.log("✓ Admin schema is up to date: all required tables and columns exist.");
    return;
  }

  console.error(`✗ ${issues.length} schema issue${issues.length === 1 ? "" : "s"} found:\n`);
  for (const issue of issues) console.error(`  - ${issue}`);
  console.error(
    "\nApply the pending files in supabase/migrations (for example 005_admin_full_pages.sql) " +
      "in the Supabase SQL Editor, then run npm run db:check again."
  );
  process.exitCode = 1;
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
