import type { NextRequest } from "next/server"

import { refreshSupabaseSession } from "@/lib/supabase/session"

export function proxy(request: NextRequest) {
  return refreshSupabaseSession(request)
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|assets/|content-runtime/diagram|favicon.ico|robots.txt|sitemap.xml).*)",
  ],
}
