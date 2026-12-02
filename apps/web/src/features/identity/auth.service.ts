"use client"

import { sanitizeInternalPath } from "@rabit/auth"
import { appError, type ApiResult } from "@rabit/foundation/contracts"
import type { QueryClient } from "@tanstack/react-query"
import { createSupabaseBrowserClient } from "@/lib/supabase/client"
import { clearSearchStorage } from "@/features/search/storage"
import { clearWorkspaceDraftsForSignOut } from "@/features/workspace/lib/workspace-drafts"
import { workspaceKeys } from "@/features/workspace/lib/use-workspace-realtime"
import { identityKeys } from "./query-keys"

export async function startGoogleOAuth(options: {
  next?: string | null
  reauthenticate?: boolean
}): Promise<ApiResult<{ url: string }>> {
  try {
    const supabase = createSupabaseBrowserClient()
    const safeNext = sanitizeInternalPath(options.next, "/docs")
    const callbackUrl = new URL("/auth/callback", window.location.origin)
    callbackUrl.searchParams.set("next", safeNext)

    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: callbackUrl.toString(),
        queryParams: {
          prompt: options.reauthenticate
            ? "consent select_account"
            : "select_account",
        },
      },
    })

    if (error || !data.url) {
      return {
        ok: false,
        error: appError(
          error?.message.toLowerCase().includes("provider")
            ? "SERVICE_UNAVAILABLE"
            : "UNKNOWN_ERROR",
        ),
      }
    }

    return { ok: true, data: { url: data.url } }
  } catch {
    return { ok: false, error: appError("NETWORK_ERROR") }
  }
}

export async function signOutIdentity(
  queryClient: QueryClient,
  scope: "local" | "others" | "global" = "local",
): Promise<ApiResult<{ scope: "local" | "others" | "global" }>> {
  try {
    const supabase = createSupabaseBrowserClient()
    if (scope === "local" || scope === "global") {
      // Log the session event before local session cookies are cleared.
      await fetch("/api/identity/security/events", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          eventType:
            scope === "global" ? "session.revoked_all" : "auth.signout",
        }),
      }).catch(() => undefined)
    }

    const { error } = await supabase.auth.signOut({ scope })
    if (error) {
      return { ok: false, error: appError("UNKNOWN_ERROR") }
    }

    if (scope === "others") {
      await fetch("/api/identity/security/events", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ eventType: "session.revoked_others" }),
      }).catch(() => undefined)
      await queryClient.invalidateQueries({
        queryKey: identityKeys.securityEvents(),
      })
    } else {
      await queryClient.cancelQueries({ queryKey: identityKeys.all })
      queryClient.removeQueries({ queryKey: identityKeys.all })
      await queryClient.cancelQueries({ queryKey: ["mcp"] })
      queryClient.removeQueries({ queryKey: ["mcp"] })
      await queryClient.cancelQueries({ queryKey: workspaceKeys.all })
      queryClient.removeQueries({ queryKey: workspaceKeys.all })
      clearSearchStorage()
      clearWorkspaceDraftsForSignOut()
    }

    return { ok: true, data: { scope } }
  } catch {
    return { ok: false, error: appError("NETWORK_ERROR") }
  }
}
