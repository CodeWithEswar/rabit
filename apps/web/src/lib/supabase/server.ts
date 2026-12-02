import "server-only"

import type { Database } from "@rabit/database"
import { createServerClient } from "@supabase/ssr"
import { cookies } from "next/headers"

import { publicEnv } from "@/config/env"
import { requireSupabaseConfig } from "@/config/env-schema"

export async function createSupabaseServerClient() {
  const { url, publishableKey } = requireSupabaseConfig(publicEnv)
  const cookieStore = await cookies()

  return createServerClient<Database>(url, publishableKey, {
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) {
            cookieStore.set(name, value, options)
          }
        } catch (error) {
          // Server Components have read-only cookies. The proxy handles session refresh.
          if (
            !(error instanceof Error) ||
            !error.message.includes("Cookies can only be modified")
          ) {
            throw error
          }
        }
      },
    },
  })
}
