"use client"

import { Avatar, Button, DropdownMenu, Tooltip, toast } from "@rabit/ui"
import { Icon } from "@rabit/ui/icons"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useEffect, useState } from "react"
import { publicEnv } from "@/config/env"
import { getSupabaseConfig } from "@/config/env-schema"
import { createSupabaseBrowserClient } from "@/lib/supabase/client"

type AccountSummary = {
  displayName: string
  username: string | null
  avatarSeed: string | null
  avatarVersion: number
}

const summaryCache = new Map<string, AccountSummary | null>()
const inflightSummaryRequests = new Map<
  string,
  Promise<AccountSummary | null>
>()

export function resetAccountNavCache() {
  summaryCache.clear()
  inflightSummaryRequests.clear()
}

function resolveSessionDisplayName(
  session: {
    user?: {
      email?: string | null
      user_metadata?: Record<string, unknown>
    } | null
  } | null,
): string | null {
  const user = session?.user
  if (!user) return null
  const meta = user.user_metadata ?? {}
  const candidate =
    meta.full_name ?? meta.name ?? meta.preferred_username ?? null
  if (typeof candidate === "string" && candidate.trim()) {
    return candidate.trim().slice(0, 80)
  }
  if (typeof user.email === "string" && user.email.includes("@")) {
    return user.email.split("@")[0]?.trim() || null
  }
  return null
}

async function fetchAccountSummary(
  userId: string,
  force = false,
): Promise<AccountSummary | null> {
  if (!force && summaryCache.has(userId)) {
    return summaryCache.get(userId) ?? null
  }
  const existing = inflightSummaryRequests.get(userId)
  if (!force && existing) {
    return existing
  }

  const request = (async () => {
    try {
      let res = await fetch("/api/identity/account", { cache: "no-store" })
      if (!res.ok && res.status >= 500) {
        await new Promise((resolve) => setTimeout(resolve, 200))
        res = await fetch("/api/identity/account", { cache: "no-store" })
      }
      if (!res.ok) return null
      const payload = (await res.json()) as {
        authenticated?: boolean
        profile?: AccountSummary | null
      }
      const profile = payload.profile ?? null
      if (payload.authenticated && profile) {
        summaryCache.set(userId, profile)
      }
      return profile
    } catch {
      return null
    } finally {
      inflightSummaryRequests.delete(userId)
    }
  })()

  inflightSummaryRequests.set(userId, request)
  return request
}

export function AccountNavAction({
  className,
  onNavigate,
}: {
  className?: string
  onNavigate?: () => void
}) {
  const router = useRouter()
  const [signedIn, setSignedIn] = useState(false)
  const [fallbackName, setFallbackName] = useState<string | null>(null)
  const [summary, setSummary] = useState<AccountSummary | null>(null)
  const [loadingProfile, setLoadingProfile] = useState(false)
  const [signingOut, setSigningOut] = useState(false)

  useEffect(() => {
    if (!getSupabaseConfig(publicEnv)) return
    const supabase = createSupabaseBrowserClient()
    let active = true
    let currentUserId: string | null = null

    async function loadSummary(
      session: {
        user?: {
          id: string
          email?: string | null
          user_metadata?: Record<string, unknown>
        } | null
      } | null,
      force = false,
    ) {
      const userId = session?.user?.id ?? null
      if (!userId) {
        currentUserId = null
        resetAccountNavCache()
        if (active) {
          setSignedIn(false)
          setFallbackName(null)
          setSummary(null)
          setLoadingProfile(false)
        }
        return
      }

      currentUserId = userId
      const cached = !force ? summaryCache.get(userId) : undefined
      const sessionName = resolveSessionDisplayName(session)

      if (active) {
        setSignedIn(true)
        setFallbackName(sessionName)
        if (cached) {
          setSummary(cached)
          setLoadingProfile(false)
          return
        }
        setLoadingProfile(true)
      }

      const profile = await fetchAccountSummary(userId, force)
      if (!active || currentUserId !== userId) return
      if (profile) {
        setSummary(profile)
      }
      setLoadingProfile(false)
    }

    void supabase.auth.getSession().then(({ data }) => {
      void loadSummary(data.session)
    })

    const { data: listener } = supabase.auth.onAuthStateChange(
      (event, session) => {
        const forceRefresh = event === "SIGNED_IN" || event === "USER_UPDATED"
        void loadSummary(session, forceRefresh)
      },
    )

    function handleAccountUpdated() {
      if (!currentUserId) return
      summaryCache.delete(currentUserId)
      void supabase.auth.getSession().then(({ data }) => {
        void loadSummary(data.session, true)
      })
    }

    window.addEventListener("rabit:account-updated", handleAccountUpdated)

    return () => {
      active = false
      listener.subscription.unsubscribe()
      window.removeEventListener("rabit:account-updated", handleAccountUpdated)
    }
  }, [])

  if (!signedIn) {
    return (
      <Tooltip
        label="Sign in"
        description="Continue with your Google account"
        side="bottom"
      >
        <Button asChild variant="secondary" className={className}>
          <Link href="/auth" aria-label="Sign in" onClick={onNavigate}>
            <span className="ui-button-label">
              <Icon name="login" size={16} />
              <span className="rabit-account-trigger-label">Sign in</span>
            </span>
          </Link>
        </Button>
      </Tooltip>
    )
  }

  const displayName = summary?.displayName || fallbackName || "Account"
  const compactLabel = summary?.username ? `@${summary.username}` : displayName

  async function handleSignOut() {
    if (signingOut) return
    setSigningOut(true)
    try {
      const supabase = createSupabaseBrowserClient()
      await fetch("/api/identity/security/events", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ eventType: "auth.signout" }),
      }).catch(() => undefined)
      const { error } = await supabase.auth.signOut({ scope: "local" })
      if (error) {
        toast.error("Unable to sign out right now.")
        return
      }
      resetAccountNavCache()
      setSignedIn(false)
      setFallbackName(null)
      setSummary(null)
      onNavigate?.()
      router.replace("/auth")
      router.refresh()
    } finally {
      setSigningOut(false)
    }
  }

  return (
    <DropdownMenu
      align="end"
      menuClassName="rabit-account-menu"
      tooltip={{
        label: displayName,
        description: summary?.username
          ? `@${summary.username} · Account menu`
          : "Account, security & preferences",
        side: "bottom",
      }}
      trigger={
        <Button
          type="button"
          variant="secondary"
          className={className}
          aria-label={displayName}
        >
          <Avatar
            seed={summary?.avatarSeed}
            version={summary?.avatarVersion}
            name={displayName}
            size="xs"
            shape="circle"
            loading={loadingProfile && !summary && !fallbackName}
            decorative
          />
          <span className="rabit-account-trigger-label">{compactLabel}</span>
          <Icon
            name="chevron"
            size={12}
            className="rabit-account-trigger-chevron"
          />
        </Button>
      }
      header={
        <>
          <Avatar
            seed={summary?.avatarSeed}
            version={summary?.avatarVersion}
            name={displayName}
            size="md"
            shape="rounded"
            loading={loadingProfile && !summary}
            decorative
          />
          <div style={{ minWidth: 0 }}>
            <div
              style={{
                fontWeight: 600,
                fontSize: "0.875rem",
                lineHeight: 1.25,
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
              }}
            >
              {displayName}
            </div>
            {summary?.username && (
              <div
                style={{
                  color: "var(--text-secondary)",
                  fontSize: "0.75rem",
                  lineHeight: 1.25,
                }}
              >
                @{summary.username}
              </div>
            )}
          </div>
        </>
      }
      actions={[
        {
          id: "account",
          label: "Account",
          icon: <Icon name="user" size={16} />,
          onSelect: () => {
            onNavigate?.()
            router.push("/settings/account")
          },
        },
        {
          id: "security",
          label: "Security",
          icon: <Icon name="lock" size={16} />,
          onSelect: () => {
            onNavigate?.()
            router.push("/settings/security")
          },
        },
        {
          id: "appearance",
          label: "Appearance",
          icon: <Icon name="sun" size={16} />,
          onSelect: () => {
            onNavigate?.()
            router.push("/settings/appearance")
          },
        },
        {
          id: "mcp",
          label: "MCP Console",
          icon: <Icon name="terminal" size={16} />,
          onSelect: () => {
            onNavigate?.()
            router.push("/settings/mcp")
          },
        },
        {
          id: "sign-out",
          label: signingOut ? "Signing out…" : "Sign out",
          disabled: signingOut,
          destructive: true,
          icon: <Icon name={signingOut ? "loading" : "logout"} size={16} />,
          onSelect: () => {
            void handleSignOut()
          },
        },
      ]}
    />
  )
}
