// Server-side backend client that only needs the PUBLIC (publishable) key.
// Works on any host (Lovable hosting, your own Cloudflare Worker, etc.) even
// when no server environment variables are configured, because the public
// URL/key are safe to ship and are baked in at build time as a fallback.
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";

const FALLBACK_URL = "https://xxmfzehciqvuamgwnglr.supabase.co";
const FALLBACK_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inh4bWZ6ZWhjaXF2dWFtZ3duZ2xyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODEwNjIzMjUsImV4cCI6MjA5NjYzODMyNX0.Q76TPtg4K8_NNzoXyRhqHWO89UsO98btWOv0O0TtLhE";

function readEnv(name: string): string | undefined {
  try {
    return typeof process !== "undefined" ? process.env[name] : undefined;
  } catch {
    return undefined;
  }
}

export function getPublicDb() {
  const url = readEnv("SUPABASE_URL") || import.meta.env.VITE_SUPABASE_URL || FALLBACK_URL;
  const key =
    readEnv("SUPABASE_PUBLISHABLE_KEY") || import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || FALLBACK_KEY;
  return createClient<Database>(url, key, {
    auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
  });
}
