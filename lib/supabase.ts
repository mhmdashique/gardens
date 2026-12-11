import { createClient } from "@supabase/supabase-js";

const publicSupabaseUrl =
  process.env.NEXT_PUBLIC_SUPABASE_URL || "https://placeholder.supabase.co";
const serverSupabaseUrl =
  process.env.SUPABASE_URL ||
  process.env.NEXT_PUBLIC_SUPABASE_URL ||
  "https://placeholder.supabase.co";
const supabasePublishableKey =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  "placeholder-anon-key";

export function createBrowserSupabaseClient(realtimeToken?: string) {
  return createClient(publicSupabaseUrl, supabasePublishableKey, {
    global: realtimeToken
      ? { headers: { Authorization: `Bearer ${realtimeToken}` } }
      : undefined,
    realtime: {
      params: {
        eventsPerSecond: 10,
      },
    },
  });
}

export function createServiceSupabaseClient() {
  const secretKey =
    process.env.SUPABASE_SECRET_KEY ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    "placeholder-service-key";
  return createClient(serverSupabaseUrl, secretKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}

export const supabaseAdmin = createServiceSupabaseClient();
