import bcrypt from "bcryptjs";
import { randomBytes } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { loadEnvConfig } from "@next/env";

loadEnvConfig(process.cwd());

async function main() {
  const supabaseUrl =
    process.env.NEXT_PUBLIC_SUPABASE_URL ||
    process.env.SUPABASE_URL ||
    "";
  const serviceRoleKey =
    process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || "";

  if (!supabaseUrl) {
    throw new Error(
      "Set NEXT_PUBLIC_SUPABASE_URL (or SUPABASE_URL) in your environment/.env"
    );
  }
  if (!serviceRoleKey) {
    throw new Error(
      "Set SUPABASE_SECRET_KEY (or the legacy SUPABASE_SERVICE_ROLE_KEY) in your environment/.env."
    );
  }

  const supabase = createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const email = (process.env.ADMIN_EMAIL || "admin@example.test").trim().toLowerCase();
  const username = process.env.ADMIN_USERNAME?.trim() || "demo-admin";
  const name = process.env.ADMIN_NAME?.trim() || "GreenNest Demo Admin";
  const configuredPassword = process.env.ADMIN_PASSWORD;

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error("Set ADMIN_EMAIL to a valid email address in your environment/.env");
  }
  if (configuredPassword && configuredPassword.length < 12) {
    throw new Error("ADMIN_PASSWORD must be at least 12 characters.");
  }

  // Ensure SUPER_ADMIN role exists
  let roleId: string | null = null;
  const { data: existingRole, error: roleErr } = await supabase
    .from("roles")
    .select("id,name")
    .eq("name", "SUPER_ADMIN")
    .maybeSingle();

  if (roleErr) {
    throw new Error(`Failed to query roles table: ${roleErr.message}`);
  }

  if (existingRole?.id) {
    roleId = existingRole.id;
  } else {
    const { data: createdRole, error: createRoleErr } = await supabase
      .from("roles")
      .insert({
        name: "SUPER_ADMIN",
        description: "Full access to the admin dashboard",
      })
      .select("id")
      .single();

    if (createRoleErr || !createdRole?.id) {
      throw new Error(
        `Failed to create SUPER_ADMIN role: ${createRoleErr?.message || "unknown error"}`
      );
    }
    roleId = createdRole.id;
  }

  // Upsert by email: if exists, update password/role/active; else insert
  const { data: existingAdmin, error: adminLookupErr } = await supabase
    .from("admins")
    .select("id")
    .eq("email", email)
    .maybeSingle();

  if (adminLookupErr) {
    throw new Error(`Failed to query admins: ${adminLookupErr.message}`);
  }

  if (existingAdmin?.id && !configuredPassword) {
    throw new Error(
      "This admin already exists. Set ADMIN_PASSWORD to explicitly update its password."
    );
  }

  const password = configuredPassword || randomBytes(18).toString("base64url");
  const passwordHash = await bcrypt.hash(password, 12);

  if (existingAdmin?.id) {
    const { error: updateErr } = await supabase
      .from("admins")
      .update({
        username,
        name,
        password_hash: passwordHash,
        role_id: roleId,
        is_active: true,
        failed_attempts: 0,
        locked_until: null,
      })
      .eq("id", existingAdmin.id);

    if (updateErr) {
      throw new Error(`Failed to update admin: ${updateErr.message}`);
    }
    console.log(`Updated admin: ${email} (username: ${username})`);
  } else {
    const { error: insertErr } = await supabase.from("admins").insert({
      username,
      email,
      name,
      password_hash: passwordHash,
      role_id: roleId,
      is_active: true,
      failed_attempts: 0,
      locked_until: null,
    });

    if (insertErr) {
      throw new Error(`Failed to insert admin: ${insertErr.message}`);
    }
    console.log(`Created admin: ${email} (username: ${username})`);
  }

  if (!configuredPassword) {
    console.log(`Generated one-time password (save it securely): ${password}`);
  }
  console.log("Done. You can now log in at /admin/login");
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
