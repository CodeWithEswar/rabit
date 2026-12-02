import "server-only"

import type { Database } from "@rabit/database"
import { createClient } from "@supabase/supabase-js"

import { publicEnv } from "@/config/env"
import { requireSupabaseConfig } from "@/config/env-schema"
import { serverEnv } from "@/config/env.server"

export function hasSupabaseAdminConfig() {
  return Boolean(
    publicEnv.NEXT_PUBLIC_SUPABASE_URL && serverEnv.SUPABASE_SECRET_KEY,
  )
}

export function createSupabaseAdminClient() {
  const { url } = requireSupabaseConfig(publicEnv)
  const secretKey = serverEnv.SUPABASE_SECRET_KEY
  if (!secretKey) {
    throw new Error(
      "Set SUPABASE_SECRET_KEY in server configuration for privileged operations.",
    )
  }
  return createClient<Database>(url, secretKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  })
}
