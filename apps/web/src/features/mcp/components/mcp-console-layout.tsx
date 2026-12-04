"use client"

import type { McpClientId } from "@rabit/mcp-core/contracts"
import {
  BevelFrame,
  Button,
  CopyButton,
  Drawer,
  InlineMessage,
  Loader,
  type SurfaceDepth,
} from "@rabit/ui"
import { Icon, type IconName } from "@rabit/ui/icons"
import { cn } from "@rabit/ui/lib/utils"
import Image from "next/image"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { useEffect, useRef, useState, Fragment, type ReactNode } from "react"
import { RabitMcpMark } from "@/components/brand"
import { useRegisterContextualCommands } from "@/features/search/context"
import {
  mcpNavigationItems,
  type McpConsoleSectionId,
  type McpNavItem,
} from "../contracts"
import "../mcp.css"

const navIconMap: Record<McpConsoleSectionId, IconName> = {
  overview: "home",
  connections: "share",
  tools: "code",
  resources: "book",
  prompts: "terminal",
  activity: "refresh",
  permissions: "shield",
  setup: "settings",
  settings: "settings",
}

const clientMarkFiles = {
  antigravity: "antigravity.svg",
  chatgpt: "chatgpt.svg",
  claude: "claude.svg",
  cursor: "cursor.svg",
  vscode: "vscode.png",
} satisfies Record<Exclude<McpClientId, "custom">, string>

export function McpClientBadge({
  client,
  size = "md",
}: {
  client: McpClientId
  size?: "md" | "lg"
}) {
  const src =
    client === "custom"
      ? undefined
      : `/assets/icons/mcp-clients/${clientMarkFiles[client]}`
  const iconPx = size === "lg" ? 32 : 16

  return (
    <span
      className="mcp-client-badge"
      data-client={client}
      data-size={size}
      aria-hidden="true"
    >
      {!src ? (
        <Icon name="terminal" size={iconPx} />
      ) : client === "chatgpt" || client === "cursor" ? (
        <span
          className="mcp-client-mark"
          style={{ maskImage: `url(${src})` }}
        />
      ) : (
        <Image
          src={src}
          width={iconPx}
          height={iconPx}
          alt=""
          unoptimized={src.endsWith(".svg")}
        />
      )}
    </span>
  )
}

export function McpSection({
  className,
  innerClassName,
  depth = "subtle",
  children,
  ...props
}: React.ComponentProps<"section"> & {
  depth?: SurfaceDepth
  innerClassName?: string
}) {
  return (
    <BevelFrame
      as="section"
      depth={depth}
      className={cn("mcp-section-frame", className)}
      innerClassName={cn("mcp-section", innerClassName)}
      {...props}
    >
      {children}
    </BevelFrame>
  )
}

export function McpSectionHeader({
  title,
  titleId,
  description,
  actions,
  leading,
  className,
}: {
  title: ReactNode
  titleId?: string
  description?: ReactNode
  actions?: ReactNode
  leading?: ReactNode
  className?: string
}) {
  return (
    <div
      className={cn("mcp-section-header", className)}
      data-has-actions={actions ? "true" : undefined}
    >
      <div className="mcp-section-header-top">
        <div className="mcp-section-header-title-wrap">
          {leading}
          <h2 id={titleId}>{title}</h2>
        </div>
        {actions && <div className="mcp-section-header-actions">{actions}</div>}
      </div>
      {description && <p className="mcp-section-header-description">{description}</p>}
    </div>
  )
}

export function McpResponsiveAction({
  href,
  icon,
  label,
  variant = "outline",
  size = "sm",
  disabled,
  loading = false,
  loadingLabel,
  onClick,
}: {
  href?: string
  icon: IconName
  label: string
  variant?: "primary" | "secondary" | "outline" | "ghost" | "destructive"
  size?: "xs" | "sm" | "md"
  disabled?: boolean
  loading?: boolean
  loadingLabel?: string
  onClick?: () => void
}) {
  const glyph = loading ? (
    <Loader size="xs" label={loadingLabel ?? label} />
  ) : (
    <Icon name={icon} size={16} />
  )

  if (href) {
    return (
      <Button
        asChild
        size={size}
        variant={variant}
        disabled={disabled}
        className="mcp-responsive-action"
      >
        <Link href={href} aria-label={label} title={label}>
          {glyph}
          <span className="mcp-action-label">{label}</span>
        </Link>
      </Button>
    )
  }

  return (
    <Button
      size={size}
      variant={variant}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      aria-label={label}
      title={label}
      className="mcp-responsive-action"
      leading={glyph}
      onClick={onClick}
    >
      <span className="mcp-action-label">
        {loading && loadingLabel ? loadingLabel : label}
      </span>
    </Button>
  )
}

export function EndpointDisplay({
  endpoint,
  isLocalDevelopment,
}: {
  endpoint: string | null
  isLocalDevelopment: boolean
}) {
  if (!endpoint) {
    return (
      <InlineMessage variant="warning">
        Remote MCP endpoint is not configured (`NEXT_PUBLIC_MCP_URL` is unset).
        Only local STDIO development setups are available until an HTTPS MCP
        endpoint is published.
      </InlineMessage>
    )
  }

  return (
    <div style={{ display: "grid", gap: "0.5rem" }}>
      <div className="mcp-endpoint-box">
        <div
          className="mcp-endpoint-scroll"
          tabIndex={0}
          aria-label="MCP remote endpoint URL"
        >
          <span className="mcp-endpoint-url">{endpoint}</span>
        </div>
        <CopyButton value={endpoint} label="Copy MCP endpoint URL" />
      </div>
      {isLocalDevelopment && (
        <span
          style={{
            fontSize: "0.75rem",
            color: "var(--text-secondary)",
          }}
        >
          Local development loopback endpoint — configure `NEXT_PUBLIC_MCP_URL`
          with a public HTTPS origin before connecting remote cloud assistants.
        </span>
      )}
    </div>
  )
}

function McpSectionNavigation({
  items,
  current,
  onNavigate,
}: {
  items: readonly McpNavItem[]
  current?: McpConsoleSectionId
  onNavigate?: () => void
}) {
  return (
    <nav aria-label="MCP Console sections" className="mcp-console-nav">
      {items.map(({ id, href, label }) => (
        <Link
          key={id}
          href={href}
          className="mcp-console-nav-link"
          aria-current={id === current ? "page" : undefined}
          onClick={onNavigate}
        >
          <Icon name={navIconMap[id]} size={16} />
          <span>{label}</span>
        </Link>
      ))}
    </nav>
  )
}

export interface McpBreadcrumbItem {
  label: string
  href?: string
}

export function McpConsoleLayout({
  section,
  title,
  shortTitle,
  breadcrumb,
  authenticated = true,
  actions,
  children,
}: {
  section: McpConsoleSectionId
  title: string
  shortTitle?: string
  description?: string
  breadcrumb?: readonly McpBreadcrumbItem[]
  authenticated?: boolean
  actions?: ReactNode
  children: ReactNode
}) {
  const pathname = usePathname()
  const [drawerOpenAt, setDrawerOpenAt] = useState<string | null>(null)
  const consoleRef = useRef<HTMLDivElement>(null)
  const mobileNavRef = useRef<HTMLDivElement>(null)
  const drawerOpen = drawerOpenAt === pathname

  useEffect(() => {
    const consoleElement = consoleRef.current
    if (!drawerOpen || !consoleElement) return
    const observer = new ResizeObserver(() => {
      if (!mobileNavRef.current?.getClientRects().length) setDrawerOpenAt(null)
    })
    observer.observe(consoleElement)
    return () => observer.disconnect()
  }, [drawerOpen])

  const visibleNav = mcpNavigationItems.filter(
    (item) => authenticated || !item.requiresAuth,
  )
  const activeNav =
    visibleNav.find((item) => item.id === section) ?? visibleNav[0]

  useRegisterContextualCommands(
    "mcp-console-sections",
    visibleNav.map((item) => ({
      id: `ctx:mcp:${item.id}`,
      kind: "mcp-section" as const,
      domain: "mcp" as const,
      title: `Go to MCP ${item.label}`,
      subtitle: item.description,
      href: item.href,
      breadcrumb: `MCP Console / ${item.label}`,
      category: "Current page",
      icon: navIconMap[item.id],
      score: 32,
      sourceWeight: 26,
      keywords: ["mcp", item.label, item.description],
      preview: {
        summary: item.description,
      },
    })),
  )

  return (
    <div className="mcp-console" ref={consoleRef}>
      <div className="mcp-mobile-subnav-bar" ref={mobileNavRef}>
        <div className="mcp-mobile-current-section">
          <RabitMcpMark size={28} />
          <span>{activeNav?.label ?? title}</span>
        </div>
        <Drawer
          open={drawerOpen}
          onOpenChange={(open) => setDrawerOpenAt(open ? pathname : null)}
          title="MCP sections"
          className="mcp-section-drawer"
          onCloseAutoFocus={(event) => {
            if (mobileNavRef.current?.getClientRects().length) return
            const currentLink =
              consoleRef.current?.querySelector<HTMLAnchorElement>(
                '.mcp-console-sidebar a[aria-current="page"]',
              )
            if (currentLink) {
              event.preventDefault()
              currentLink.focus()
            }
          }}
          trigger={
            <Button
              size="sm"
              variant="outline"
              leading={<Icon name="menu" size={16} />}
            >
              Sections
            </Button>
          }
        >
          <McpSectionNavigation
            items={visibleNav}
            current={activeNav?.id}
            onNavigate={() => setDrawerOpenAt(null)}
          />
        </Drawer>
      </div>

      <div className="mcp-console-shell">
        <aside className="mcp-console-sidebar">
          <div className="mcp-console-sidebar-inner">
            <div className="mcp-console-identity">
              <RabitMcpMark size={32} />
              <div className="mcp-console-identity-copy">
                <strong>Rabit MCP</strong>
                <span>Console · v1.0.0</span>
              </div>
            </div>
            <McpSectionNavigation items={visibleNav} current={activeNav?.id} />
          </div>
        </aside>

        <main className="mcp-console-main">
          <header className="mcp-page-header">
            <div className="mcp-page-header-copy">
              {breadcrumb && breadcrumb.length > 0 && (
                <nav aria-label="Breadcrumb" className="mcp-breadcrumb">
                  {breadcrumb.map((crumb, idx) => (
                    <Fragment key={`${crumb.label}:${idx}`}>
                      {idx > 0 && (
                        <span className="mcp-breadcrumb-sep" aria-hidden="true">
                          /
                        </span>
                      )}
                      {crumb.href ? (
                        <Link href={crumb.href} className="mcp-breadcrumb-link">
                          {crumb.label}
                        </Link>
                      ) : (
                        <span
                          className="mcp-breadcrumb-current"
                          aria-current="page"
                        >
                          {crumb.label}
                        </span>
                      )}
                    </Fragment>
                  ))}
                </nav>
              )}
              <h1>
                {shortTitle ? (
                  <>
                    <span className="mcp-title-desktop">{title}</span>
                    <span className="mcp-title-mobile" aria-hidden="true">
                      {shortTitle}
                    </span>
                  </>
                ) : (
                  title
                )}
              </h1>
            </div>
            {actions && (
              <div className="mcp-page-header-actions">{actions}</div>
            )}
          </header>
          {children}
        </main>
      </div>
    </div>
  )
}
