"use client"

import { Button, IconButton, TruncatedTooltip, toast } from "@rabit/ui"
import { Icon, type IconName } from "@rabit/ui/icons"
import { useQueryClient } from "@tanstack/react-query"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { useState, type ReactNode } from "react"
import { AppearanceSwitch } from "@/components/appearance-switch"
import { RabitBrand } from "@/components/brand"
import { ApplicationShell } from "@/components/layout/application-shell"
import { MobileNavigationHeader } from "@/components/mobile-navigation"
import { NavigationSearch } from "@/components/navigation-search"
import { signOutIdentity } from "@/features/identity/auth.service"
import { QueryProvider } from "@/providers/query-provider"

const settingsNavSections: readonly {
  id: string
  label: string
  items: readonly {
    label: string
    href: string
    icon: IconName
  }[]
}[] = [
  {
    id: "personal",
    label: "Personal",
    items: [
      { label: "Account", href: "/settings/account", icon: "user" },
      { label: "Security", href: "/settings/security", icon: "shield" },
    ],
  },
  {
    id: "customization",
    label: "Customization",
    items: [
      { label: "Appearance", href: "/settings/appearance", icon: "sun" },
      {
        label: "Typography",
        href: "/settings/appearance/fonts",
        icon: "wrap-text",
      },
    ],
  },
  {
    id: "developer",
    label: "Developer",
    items: [
      {
        label: "MCP Connections",
        href: "/settings/mcp/connections",
        icon: "share",
      },
      { label: "Permissions", href: "/settings/mcp/permissions", icon: "lock" },
    ],
  },
]

function SettingsSidebarNav({ pathname }: { pathname: string }) {
  return (
    <nav aria-label="Settings sections" className="rabit-nav-groups">
      {settingsNavSections.map((group) => (
        <div key={group.id} className="rabit-nav-group">
          <div className="rabit-nav-group-header" aria-hidden="true">
            <span>{group.label}</span>
          </div>
          <ul className="rabit-nav-list">
            {group.items.map((item) => {
              const active = pathname === item.href
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="rabit-nav-item"
                    aria-current={active ? "page" : undefined}
                    data-active={active || undefined}
                  >
                    <Icon name={item.icon} size={18} />
                    <TruncatedTooltip
                      text={item.label}
                      className="rabit-nav-label"
                      side="right"
                    />
                  </Link>
                </li>
              )
            })}
          </ul>
        </div>
      ))}
    </nav>
  )
}

function SignOutAction({ compact = false }: { compact?: boolean }) {
  const queryClient = useQueryClient()
  const router = useRouter()
  const [pending, setPending] = useState(false)

  async function handleSignOut() {
    if (pending) return
    setPending(true)
    const result = await signOutIdentity(queryClient, "local")
    setPending(false)
    if (!result.ok) {
      toast.error(result.error.message)
      return
    }
    router.replace("/auth")
    router.refresh()
  }

  if (compact) {
    return (
      <IconButton
        label={pending ? "Signing out…" : "Sign out"}
        variant="secondary"
        disabled={pending}
        onClick={() => void handleSignOut()}
      >
        <Icon name={pending ? "loading" : "logout"} size={16} />
      </IconButton>
    )
  }

  return (
    <Button
      variant="ghost"
      loading={pending}
      loadingText="Signing out…"
      leading={<Icon name="logout" size={16} />}
      onClick={() => void handleSignOut()}
    >
      Sign out
    </Button>
  )
}

export function IdentityShell({
  authenticated = false,
  showSettingsNav = false,
  mobileTitle,
  mobileSubtitle,
  mobileBackHref = "/docs",
  mobileExplicitBackHref,
  onMobileBack,
  mobileTrailing,
  children,
}: {
  authenticated?: boolean
  showSettingsNav?: boolean
  mobileTitle?: string
  mobileSubtitle?: string
  mobileBackHref?: string
  mobileExplicitBackHref?: string
  onMobileBack?: () => void
  mobileTrailing?: ReactNode
  children: ReactNode
}) {
  const pathname = usePathname()

  const resolvedTitle =
    mobileTitle ??
    (pathname === "/settings/security"
      ? "Security"
      : pathname === "/settings/account"
        ? "Account"
        : pathname.startsWith("/settings/mcp")
          ? "MCP Console"
          : pathname.startsWith("/auth/verify")
            ? "Verify identity"
            : pathname.startsWith("/onboarding")
              ? "Your profile"
              : "Sign in")

  const resolvedBackHref =
    mobileExplicitBackHref ??
    (pathname === "/settings/security" || pathname.startsWith("/settings/mcp")
      ? "/settings/account"
      : mobileBackHref)

  if (showSettingsNav) {
    const isMcpRoute = pathname.startsWith("/settings/mcp")
    return (
      <QueryProvider>
        <ApplicationShell
          workspaceId={isMcpRoute ? "mcp" : "settings"}
          contentVariant={isMcpRoute ? "edge-to-edge" : undefined}
          workspaceTitle={resolvedTitle}
          sidebarContent={
            isMcpRoute ? undefined : <SettingsSidebarNav pathname={pathname} />
          }
          showWorkspaceHeader={!isMcpRoute}
          workspaceBreadcrumb={
            isMcpRoute
              ? undefined
              : [
                  { label: "Settings", href: "/settings/account" },
                  { label: resolvedTitle },
                ]
          }
          mobileBackHref={resolvedBackHref}
          toolbarActions={authenticated ? <SignOutAction compact /> : undefined}
        >
          {children}
        </ApplicationShell>
      </QueryProvider>
    )
  }

  return (
    <QueryProvider>
      <div className="identity-page">
        <header className="identity-header">
          <div className="identity-header-inner">
            <div className="identity-header-nav">
              <RabitBrand home className="identity-header-brand" />
              {showSettingsNav && (
                <nav
                  aria-label="Account settings"
                  className="identity-header-nav"
                >
                  <Button
                    asChild
                    variant={
                      pathname === "/settings/account" ? "secondary" : "ghost"
                    }
                  >
                    <Link href="/settings/account">Account</Link>
                  </Button>
                  <Button
                    asChild
                    variant={
                      pathname === "/settings/security" ? "secondary" : "ghost"
                    }
                  >
                    <Link href="/settings/security">Security</Link>
                  </Button>
                  <Button
                    asChild
                    variant={
                      pathname.startsWith("/settings/mcp")
                        ? "secondary"
                        : "ghost"
                    }
                  >
                    <Link href="/settings/mcp">MCP</Link>
                  </Button>
                  <Button asChild variant="ghost">
                    <Link href="/settings/appearance">Appearance</Link>
                  </Button>
                  <Button asChild variant="ghost">
                    <Link href="/docs">Docs</Link>
                  </Button>
                </nav>
              )}
            </div>
            <div className="identity-header-actions">
              <NavigationSearch
                groups={[]}
                label="Search Rabit"
                showLabel
                responsiveCompact
              />
              <AppearanceSwitch />
              {authenticated && <SignOutAction />}
            </div>
          </div>
        </header>

        <MobileNavigationHeader
          className="identity-mobile-header"
          title={resolvedTitle}
          subtitle={mobileSubtitle}
          backHref={resolvedBackHref}
          explicitBackHref={mobileExplicitBackHref}
          onBack={onMobileBack}
          trailing={
            mobileTrailing ?? (
              <>
                <NavigationSearch
                  groups={[]}
                  label="Search Rabit"
                  className="rabit-cmd-mobile-trigger"
                />
                <AppearanceSwitch />
                {authenticated && <SignOutAction compact />}
              </>
            )
          }
        />

        {showSettingsNav && (
          <nav
            aria-label="Mobile settings sections"
            className="identity-mobile-settings-tabs"
          >
            <Link
              href="/settings/account"
              aria-current={
                pathname === "/settings/account" ? "page" : undefined
              }
            >
              Profile
            </Link>
            <Link
              href="/settings/security"
              aria-current={
                pathname === "/settings/security" ? "page" : undefined
              }
            >
              Security
            </Link>
            <Link
              href="/settings/mcp"
              aria-current={
                pathname.startsWith("/settings/mcp") ? "page" : undefined
              }
            >
              MCP
            </Link>
            <Link href="/settings/appearance">Appearance</Link>
            <Link href="/docs">Docs</Link>
          </nav>
        )}

        {children}
      </div>
    </QueryProvider>
  )
}
