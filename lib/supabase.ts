import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "https://placeholder.supabase.co";
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "placeholder-anon-key";

export function createBrowserSupabaseClient(realtimeToken?: string) {
  return createClient(supabaseUrl, supabaseAnonKey, {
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
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY || "placeholder-service-key";
  return createClient(supabaseUrl, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}

export const supabaseAdmin = createServiceSupabaseClient();
