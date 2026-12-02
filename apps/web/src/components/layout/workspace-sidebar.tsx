"use client"

import { DropdownMenu, Tooltip, TruncatedTooltip } from "@rabit/ui"
import { Icon } from "@rabit/ui/icons"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { useRef, type PointerEvent, type ReactNode } from "react"
import {
  bottomNavigationItems,
  clampWorkspaceSidebarWidth,
  globalNavigationGroups,
  isNavItemActive,
  setWorkspaceSidebarWidth,
  toggleNavGroup,
  useWorkspaceLayoutState,
  workspaceSidebarBounds,
  workspaceSwitcherOptions,
  type WorkspaceConfig,
} from "@/lib/layout"

export function WorkspaceSidebarContent({
  workspace,
  contextualNav,
  collapsed = false,
  onNavigate,
}: {
  workspace: WorkspaceConfig
  contextualNav?: ReactNode
  collapsed?: boolean
  onNavigate?: () => void
}) {
  const pathname = usePathname()
  const router = useRouter()
  const layout = useWorkspaceLayoutState()

  if (collapsed) {
    const allItems = [
      ...globalNavigationGroups.flatMap((g) => g.items),
      ...bottomNavigationItems,
    ]
    return (
      <div className="rabit-sidebar-collapsed-rail">
        <nav aria-label="Workspace navigation" className="rabit-collapsed-list">
          {allItems.map((item) => {
            const active = isNavItemActive(item, pathname)
            return (
              <Tooltip
                key={item.id}
                label={item.label}
                description={item.description}
                shortcutId={item.id === "nav-search" ? "search" : undefined}
                side="right"
                sideOffset={10}
              >
                <Link
                  href={item.href}
                  aria-label={item.label}
                  aria-current={active ? "page" : undefined}
                  className="rabit-collapsed-item"
                  data-active={active || undefined}
                  onClick={onNavigate}
                >
                  <Icon name={item.icon} size={18} />
                </Link>
              </Tooltip>
            )
          })}
        </nav>
      </div>
    )
  }

  return (
    <div className="rabit-sidebar-inner">
      {/* Compact Workspace Selector */}
      <div className="rabit-workspace-switcher-wrap">
        <DropdownMenu
          align="start"
          trigger={
            <button
              type="button"
              className="rabit-workspace-switcher"
              aria-label={`Workspace switcher: ${workspace.title}`}
            >
              <span className="rabit-ws-icon">
                <Icon name={workspace.icon} size={16} />
              </span>
              <span className="rabit-ws-meta">
                <strong>{workspace.title}</strong>
                {workspace.subtitle && <small>{workspace.subtitle}</small>}
              </span>
              <Icon name="chevron" size={16} />
            </button>
          }
          actions={workspaceSwitcherOptions.map((option) => ({
            id: option.id,
            label: option.title,
            onSelect: () => {
              router.push(option.href)
              onNavigate?.()
            },
          }))}
        />
      </div>

      {/* Scrollable navigation region */}
      <div
        className={
          workspace.id === "design-system"
            ? "rabit-sidebar-scroll ds-sidebar"
            : "rabit-sidebar-scroll"
        }
        data-native-scrollbar="compact"
      >
        <nav aria-label="Workspace navigation" className="rabit-nav-groups">
          {globalNavigationGroups.map((group) => {
            const hasActiveChild = group.items.some((item) =>
              isNavItemActive(item, pathname),
            )
            const isExpanded =
              hasActiveChild ||
              layout.expandedNavigationGroups.includes(group.id)
            return (
              <div key={group.id} className="rabit-nav-group">
                <button
                  type="button"
                  className="rabit-nav-group-header"
                  aria-expanded={isExpanded}
                  onClick={() => toggleNavGroup(group.id)}
                >
                  <span>{group.label}</span>
                  <Icon
                    name="chevron"
                    size={12}
                    className={
                      isExpanded ? "rabit-chevron-open" : "rabit-chevron-closed"
                    }
                  />
                </button>
                {isExpanded && (
                  <ul className="rabit-nav-list">
                    {group.items.map((item) => {
                      const active = isNavItemActive(item, pathname)
                      return (
                        <li key={item.id}>
                          <Link
                            href={item.href}
                            className="rabit-nav-item"
                            aria-current={active ? "page" : undefined}
                            data-active={active || undefined}
                            onClick={onNavigate}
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
                )}
              </div>
            )
          })}
        </nav>

        {/* Contextual module tree (Documentation, MCP sections, Design System) */}
        {contextualNav && (
          <div className="rabit-sidebar-contextual">{contextualNav}</div>
        )}
      </div>

      {/* Bottom fixed account actions */}
      <div className="rabit-sidebar-footer">
        {bottomNavigationItems.map((item) => {
          const active = isNavItemActive(item, pathname)
          return (
            <Link
              key={item.id}
              href={item.href}
              className="rabit-nav-item"
              aria-current={active ? "page" : undefined}
              data-active={active || undefined}
              onClick={onNavigate}
            >
              <Icon name={item.icon} size={18} />
              <TruncatedTooltip
                text={item.label}
                className="rabit-nav-label"
                side="right"
              />
            </Link>
          )
        })}
      </div>
    </div>
  )
}

export function WorkspaceSidebar({
  workspace,
  contextualNav,
  resizeLabel = "Resize workspace sidebar",
  sidebarAriaLabel = "Workspace sidebar",
  customSidebarWidth,
  onCustomResize,
}: {
  workspace: WorkspaceConfig
  contextualNav?: ReactNode
  resizeLabel?: string
  sidebarAriaLabel?: string
  customSidebarWidth?: number
  onCustomResize?: (width: number) => void
}) {
  const layout = useWorkspaceLayoutState()
  const activeWidth = customSidebarWidth ?? layout.sidebarWidth
  const starting = useRef({ x: 0, width: 0 })
  const draftWidth = useRef(activeWidth)
  const asideRef = useRef<HTMLElement>(null)

  function handlePointerMove(event: PointerEvent<HTMLDivElement>) {
    if (!event.currentTarget.hasPointerCapture(event.pointerId)) return
    const next = clampWorkspaceSidebarWidth(
      starting.current.width + event.clientX - starting.current.x,
    )
    draftWidth.current = next
    const shell = asideRef.current?.closest<HTMLElement>(".rabit-app-shell")
    shell?.style.setProperty("--shell-sidebar-width", `${next}px`)
    shell?.style.setProperty("--docs-sidebar-width", `${next}px`)
    event.currentTarget.setAttribute("aria-valuenow", String(next))
  }

  return (
    <aside
      ref={asideRef}
      className="rabit-app-sidebar"
      aria-label={sidebarAriaLabel}
      data-collapsed={layout.sidebarCollapsed || undefined}
    >
      <WorkspaceSidebarContent
        workspace={workspace}
        contextualNav={contextualNav}
        collapsed={layout.sidebarCollapsed}
      />

      {!layout.sidebarCollapsed && (
        <div
          className="rabit-sidebar-resize docs-resize"
          role="separator"
          tabIndex={0}
          aria-orientation="vertical"
          aria-label={resizeLabel}
          aria-valuemin={workspaceSidebarBounds.min}
          aria-valuemax={workspaceSidebarBounds.max}
          aria-valuenow={activeWidth}
          onPointerDown={(event) => {
            if (event.button !== 0) return
            starting.current = {
              x: event.clientX,
              width: activeWidth,
            }
            draftWidth.current = activeWidth
            event.currentTarget.setPointerCapture(event.pointerId)
          }}
          onPointerMove={handlePointerMove}
          onLostPointerCapture={() => {
            setWorkspaceSidebarWidth(draftWidth.current)
            onCustomResize?.(draftWidth.current)
          }}
          onDoubleClick={() => {
            setWorkspaceSidebarWidth(workspaceSidebarBounds.default)
            onCustomResize?.(workspaceSidebarBounds.default)
          }}
          onKeyDown={(event) => {
            const { key } = event
            if (
              !["ArrowLeft", "ArrowRight", "Home", "End", "Enter"].includes(key)
            )
              return
            event.preventDefault()
            const next =
              key === "Home"
                ? workspaceSidebarBounds.min
                : key === "End"
                  ? workspaceSidebarBounds.max
                  : key === "Enter"
                    ? workspaceSidebarBounds.default
                    : clampWorkspaceSidebarWidth(
                        activeWidth + (key === "ArrowRight" ? 12 : -12),
                      )
            setWorkspaceSidebarWidth(next)
            onCustomResize?.(next)
          }}
        />
      )}
    </aside>
  )
}
