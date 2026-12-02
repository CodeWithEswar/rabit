"use client"

import { Button, IconButton, Tooltip } from "@rabit/ui"
import { Icon } from "@rabit/ui/icons"
import Link from "next/link"
import { usePathname } from "next/navigation"
import type { ReactNode, RefObject } from "react"
import { AppearanceSwitch } from "@/components/appearance-switch"
import { RabitBrand } from "@/components/brand"
import { NavigationBackButton } from "@/components/mobile-navigation"
import {
  NavigationSearch,
  type NavigationSearchGroup,
} from "@/components/navigation-search"
import { AccountNavAction } from "@/features/identity/components/account-nav-action"
import { HeaderXpIndicator } from "@/features/learning/rewards/header-xp-indicator"
import { useWorkspaceHistory } from "@/lib/layout/history"
import {
  setWorkspaceFocusMode,
  toggleSecondaryPanel,
  toggleSidebarCollapsed,
  useWorkspaceLayoutState,
} from "@/lib/layout/store"
import type { WorkspaceConfig } from "@/lib/layout/types"

export function ApplicationToolbar({
  workspace,
  isDocs = false,
  searchGroups = [],
  searchLabel,
  toolbarActions,
  onOpenMobileMenu,
  mobileMenuLabel,
  menuButtonRef,
  mobileBackHref,
  mobileHeaderTitle,
  hasSecondaryInspector = false,
  onExitFocus,
}: {
  workspace: WorkspaceConfig
  isDocs?: boolean
  searchGroups?: readonly NavigationSearchGroup[]
  searchLabel?: string
  toolbarActions?: ReactNode
  onOpenMobileMenu?: () => void
  mobileMenuLabel?: string
  menuButtonRef?: RefObject<HTMLButtonElement | null>
  mobileBackHref?: string
  mobileHeaderTitle?: string
  hasSecondaryInspector?: boolean
  onExitFocus?: () => void
}) {
  const pathname = usePathname()
  const layout = useWorkspaceLayoutState()
  const history = useWorkspaceHistory(mobileBackHref ?? workspace.href)
  const showMobileBack =
    Boolean(mobileBackHref) &&
    pathname !== workspace.href &&
    pathname !== "/docs"

  return (
    <header
      className={isDocs ? "rabit-app-toolbar docs-header" : "rabit-app-toolbar"}
    >
      <div
        className={
          isDocs
            ? "rabit-app-toolbar-inner docs-header-inner"
            : "rabit-app-toolbar-inner"
        }
      >
        {/* Left: Brand, mobile drawer / back button, desktop sidebar & history */}
        <div className="rabit-toolbar-left">
          {onOpenMobileMenu && (
            <div className="rabit-mobile-menu-wrap docs-menu">
              <IconButton
                ref={menuButtonRef}
                label={
                  mobileMenuLabel ??
                  (isDocs
                    ? "Open documentation navigation"
                    : "Open workspace navigation")
                }
                tooltip={{
                  label:
                    mobileMenuLabel ??
                    (isDocs
                      ? "Open documentation navigation"
                      : "Open workspace navigation"),
                  side: "bottom",
                }}
                variant="ghost"
                onClick={onOpenMobileMenu}
              >
                <Icon name="menu" size={20} />
              </IconButton>
            </div>
          )}

          {showMobileBack && (
            <div className="rabit-mobile-back-wrap">
              <NavigationBackButton
                fallbackHref={mobileBackHref}
                label={`Back to ${workspace.title}`}
              />
            </div>
          )}

          <Link
            href="/"
            className="rabit-toolbar-brand"
            aria-label="Rabit home"
          >
            <RabitBrand
              mode="combined"
              decorative
              className="rabit-toolbar-brand-wordmark"
            />
            <RabitBrand
              mode="symbol"
              decorative
              className="rabit-toolbar-brand-symbol"
            />
          </Link>

          {!layout.focusMode && (
            <IconButton
              label={
                layout.sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"
              }
              tooltip={{
                label: layout.sidebarCollapsed
                  ? "Expand sidebar"
                  : "Collapse sidebar",
                shortcutId: "toggle-sidebar",
                side: "bottom",
              }}
              variant="ghost"
              className="rabit-toolbar-icon-btn rabit-desktop-only"
              onClick={() => toggleSidebarCollapsed()}
            >
              <Icon name="menu" size={16} />
            </IconButton>
          )}

          <div
            className="rabit-toolbar-history rabit-desktop-only"
            role="group"
            aria-label="Workspace history"
          >
            <IconButton
              label="Go back"
              tooltip={{ label: "Go back", side: "bottom" }}
              disabledReason="No previous page is available"
              variant="ghost"
              className="rabit-toolbar-icon-btn"
              disabled={!history.canGoBack}
              onClick={history.goBack}
            >
              <Icon name="arrow-left" size={16} />
            </IconButton>
            <IconButton
              label="Go forward"
              tooltip={{ label: "Go forward", side: "bottom" }}
              disabledReason="No next page is available"
              variant="ghost"
              className="rabit-toolbar-icon-btn"
              disabled={!history.canGoForward}
              onClick={history.goForward}
            >
              <Icon name="arrow" size={16} />
            </IconButton>
          </div>

          {!isDocs && (
            <span className="rabit-toolbar-mobile-title" aria-hidden="true">
              {mobileHeaderTitle ?? workspace.title}
            </span>
          )}

          {isDocs ? (
            <nav aria-label="Platform" className="docs-platform">
              <Link href="/docs" aria-current="true">
                Docs
              </Link>
              <Link href="/design-system">Design system</Link>
            </nav>
          ) : (
            <Link
              href={workspace.href}
              className="rabit-toolbar-workspace-pill rabit-desktop-only"
            >
              <Icon name={workspace.icon} size={16} />
              <span>{workspace.title}</span>
            </Link>
          )}
        </div>

        {/* Center: Unified Command Center trigger */}
        <div className="rabit-toolbar-center">
          <NavigationSearch
            documentation={isDocs}
            label={searchLabel ?? (isDocs ? undefined : "Search anything")}
            showLabel
            responsiveCompact={!isDocs}
            groups={[...searchGroups]}
            className={searchLabel ? "rabit-toolbar-search ds-search" : "rabit-toolbar-search"}
          />
        </div>

        {/* Right: Contextual controls, Focus Exit, Appearance, Geometric Avatar / Account */}
        <div className="rabit-toolbar-right docs-header-actions">
          {layout.focusMode && (
            <Tooltip
              label="Exit focus mode"
              description="Restore workspace sidebar and navigation"
              side="bottom"
            >
              <Button
                size="sm"
                variant="secondary"
                leading={<Icon name="close" size={16} />}
                onClick={() => {
                  setWorkspaceFocusMode(false)
                  onExitFocus?.()
                }}
              >
                Exit focus
              </Button>
            </Tooltip>
          )}

          {toolbarActions}

          {hasSecondaryInspector && !layout.focusMode && (
            <IconButton
              label={
                layout.secondaryPanelOpen
                  ? "Hide inspector panel"
                  : "Show inspector panel"
              }
              tooltip={{
                label: layout.secondaryPanelOpen
                  ? "Hide inspector panel"
                  : "Show inspector panel",
                side: "bottom",
              }}
              variant="ghost"
              className="rabit-toolbar-icon-btn rabit-desktop-only"
              onClick={() => toggleSecondaryPanel()}
            >
              <Icon name="expand" size={16} />
            </IconButton>
          )}

          <HeaderXpIndicator />
          <AppearanceSwitch />
          <AccountNavAction className="docs-account-action" />
        </div>
      </div>
    </header>
  )
}
