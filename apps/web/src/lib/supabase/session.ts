import "server-only"

import type { Database } from "@rabit/database"
import { createServerClient } from "@supabase/ssr"
import { type NextRequest, NextResponse } from "next/server"

import { publicEnv } from "@/config/env"
import { getSupabaseConfig } from "@/config/env-schema"

const protectedPrefixes = [
  "/onboarding",
  "/settings/account",
  "/settings/security",
  "/auth/verify",
] as const

function isProtectedPath(pathname: string) {
  return protectedPrefixes.some(
    (prefix) => pathname === prefix || pathname.startsWith(prefix + "/"),
  )
}

export async function refreshSupabaseSession(request: NextRequest) {
  const config = getSupabaseConfig(publicEnv)
  let response = NextResponse.next({ request })
  if (!config) return response

  const supabase = createServerClient<Database>(
    config.url,
    config.publishableKey,
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll(cookiesToSet, cacheHeaders) {
          for (const { name, value } of cookiesToSet)
            request.cookies.set(name, value)

          const nextResponse = NextResponse.next({ request })
          for (const cookie of response.cookies.getAll())
            nextResponse.cookies.set(cookie)
          for (const { name, value, options } of cookiesToSet) {
            nextResponse.cookies.set(name, value, options)
          }
          for (const [name, value] of Object.entries(cacheHeaders)) {
            nextResponse.headers.set(name, value)
          }
          response = nextResponse
        },
      },
    },
  )

  const { data } = await supabase.auth.getClaims()
  const authenticated = Boolean(data?.claims?.sub)
  const pathname = request.nextUrl.pathname

  if (!authenticated && isProtectedPath(pathname)) {
    const authUrl = request.nextUrl.clone()
    authUrl.pathname = "/auth"
    const requested = pathname + request.nextUrl.search
    authUrl.search = ""
    authUrl.searchParams.set("next", requested)
    return NextResponse.redirect(authUrl)
  }

  return response
}
