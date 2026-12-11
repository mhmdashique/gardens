/**
 * Turns a Supabase/PostgREST error into a message an admin can act on.
 */
export function describeDbError(
  error: { code?: string | null; message?: string | null; details?: string | null } | null | undefined
): string {
  if (!error) return "The database request failed.";

  if (error.code === "PGRST205") {
    return "Required dashboard tables are missing. Run supabase/migrations/004_admin_dashboard_schema.sql in the Supabase SQL Editor, then retry.";
  }
  if (error.code === "42501" || error.code === "42P01") {
    return "The database rejected this request. Confirm the service role key and row-level security policies.";
  }
  if (error.code === "23505") {
    return "A record with these unique values already exists.";
  }
  if (error.code === "23503") {
    return "This record references a related record that does not exist.";
  }
  return error.message || error.details || "The database request failed.";
}
