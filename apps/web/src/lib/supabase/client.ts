"use client"

import type { Database } from "@rabit/database"
import { createBrowserClient } from "@supabase/ssr"

import { publicEnv } from "@/config/env"
import { requireSupabaseConfig } from "@/config/env-schema"

export function createSupabaseBrowserClient() {
  const { url, publishableKey } = requireSupabaseConfig(publicEnv)
  return createBrowserClient<Database>(url, publishableKey)
}
