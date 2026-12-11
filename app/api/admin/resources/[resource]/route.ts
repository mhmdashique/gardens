import { NextRequest } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";
import { apiError, apiSuccess } from "@/lib/api-response";
import { getAdminSession } from "@/lib/auth";
import { getAdminResource, type AdminResourceConfig } from "@/lib/admin-resources";
import { describeDbError } from "@/lib/db-errors";
import { revalidateStorefront } from "@/lib/storefront-revalidate";

type RouteContext = { params: Promise<{ resource: string }> };

async function resolveResource(context: RouteContext): Promise<AdminResourceConfig | null> {
  const { resource } = await context.params;
  return getAdminResource(resource);
}

function sanitize(values: unknown): Record<string, unknown> {
  if (!values || typeof values !== "object" || Array.isArray(values)) return {};
  const clean = { ...(values as Record<string, unknown>) };
  delete clean.id;
  delete clean.created_at;
  delete clean.updated_at;
  return clean;
}

type WriteResult<T> = {
  data: T | null;
  error: { code?: string; message?: string } | null;
};

function missingColumn(error: { code?: string; message?: string } | null): string | null {
  if (!error || error.code !== "PGRST204") return null;
  const match = /Could not find the '([^']+)' column/.exec(error.message ?? "");
  return match?.[1] ?? null;
}

/**
 * Writes a row and retries without any column the live schema doesn't have.
 * This keeps the admin usable when an additive migration hasn't been applied
 * yet, instead of failing the whole save with a schema-cache error.
 */
async function writeWithSchemaFallback<T>(
  values: Record<string, unknown>,
  run: (values: Record<string, unknown>) => PromiseLike<WriteResult<T>>
): Promise<WriteResult<T>> {
  let current = values;
  for (;;) {
    const result = await run(current);
    const column = missingColumn(result.error);
    if (!column || !(column in current)) return result;
    console.warn(`Dropping unknown column "${column}" from admin resource write`);
    const next = { ...current };
    delete next[column];
    if (Object.keys(next).length === 0) return result;
    current = next;
  }
}

export async function GET(req: NextRequest, context: RouteContext) {
  const session = await getAdminSession();
  if (!session) return apiError("UNAUTHORIZED", "Authentication required", 401);

  const config = await resolveResource(context);
  if (!config) return apiError("NOT_FOUND", "Unknown admin resource", 404);

  const search = new URL(req.url).searchParams
    .get("search")
    ?.replace(/[(),]/g, " ")
    .trim();
  const id = new URL(req.url).searchParams.get("id");
  const searchParams = new URL(req.url).searchParams;
  const field = searchParams.get("field");
  const fieldValue = searchParams.get("value");

  let query = supabaseAdmin.from(config.table).select(config.select ?? "*");

  if (id) {
    query = query.eq("id", id);
  } else if (search && config.searchFields.length > 0) {
    query = query.or(
      config.searchFields.map((searchField) => `${searchField}.ilike.%${search}%`).join(",")
    );
  }
  if (field && fieldValue && /^[a-z_]+$/.test(field)) {
    query = query.eq(field, fieldValue);
  }
  if (!id && config.orderBy) {
    query = query.order(config.orderBy.column, {
      ascending: config.orderBy.ascending ?? false,
    });
  }

  const { data, error } = await query.limit(id ? 1 : 500);
  if (error) {
    console.error(`GET /api/admin/resources/${config.key} error:`, error);
    return apiError("DATABASE_UNAVAILABLE", describeDbError(error), 503);
  }

  if (id) {
    if (!data || data.length === 0) return apiError("NOT_FOUND", "Record not found", 404);
    return apiSuccess(data[0]);
  }

  return apiSuccess(data ?? []);
}

export async function POST(req: NextRequest, context: RouteContext) {
  const session = await getAdminSession();
  if (!session) return apiError("UNAUTHORIZED", "Authentication required", 401);

  const config = await resolveResource(context);
  if (!config) return apiError("NOT_FOUND", "Unknown admin resource", 404);
  if (config.canCreate === false || config.readOnly) {
    return apiError("FORBIDDEN", "This resource is read-only", 403);
  }

  const values = sanitize(await req.json().catch(() => null));
  if (Object.keys(values).length === 0) {
    return apiError("VALIDATION_ERROR", "No values provided", 400);
  }

  const { data, error } = await writeWithSchemaFallback(values, (next) =>
    supabaseAdmin.from(config.table).insert(next).select().single()
  );

  if (error) {
    console.error(`POST /api/admin/resources/${config.key} error:`, error);
    return apiError("CREATE_FAILED", error.message ?? "Could not create record", 400);
  }

  revalidateStorefront();
  return apiSuccess(data);
}

export async function PATCH(req: NextRequest, context: RouteContext) {
  const session = await getAdminSession();
  if (!session) return apiError("UNAUTHORIZED", "Authentication required", 401);

  const config = await resolveResource(context);
  if (!config) return apiError("NOT_FOUND", "Unknown admin resource", 404);
  if (config.readOnly) return apiError("FORBIDDEN", "This resource is read-only", 403);

  const body = await req.json().catch(() => null);
  const id = body && typeof body.id === "string" ? body.id : null;
  const values = sanitize(body?.values);
  if (!id || Object.keys(values).length === 0) {
    return apiError("VALIDATION_ERROR", "Provide a record id and values", 400);
  }

  const { data, error } = await writeWithSchemaFallback(values, (next) =>
    supabaseAdmin.from(config.table).update(next).eq("id", id).select().single()
  );

  if (error) {
    console.error(`PATCH /api/admin/resources/${config.key} error:`, error);
    return apiError("UPDATE_FAILED", error.message ?? "Could not update record", 400);
  }

  revalidateStorefront();
  return apiSuccess(data);
}

export async function DELETE(req: NextRequest, context: RouteContext) {
  const session = await getAdminSession();
  if (!session) return apiError("UNAUTHORIZED", "Authentication required", 401);

  const config = await resolveResource(context);
  if (!config) return apiError("NOT_FOUND", "Unknown admin resource", 404);
  if (config.readOnly || config.canDelete === false) {
    return apiError("FORBIDDEN", "This resource cannot be deleted", 403);
  }

  const id = new URL(req.url).searchParams.get("id");
  if (!id) return apiError("VALIDATION_ERROR", "Record id is required", 400);

  const { error } = await supabaseAdmin.from(config.table).delete().eq("id", id);
  if (error) {
    console.error(`DELETE /api/admin/resources/${config.key} error:`, error);
    return apiError("DELETE_FAILED", error.message, 400);
  }

  revalidateStorefront();
  return apiSuccess({ deleted: true });
}
