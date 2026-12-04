"use client"

import { Breadcrumb, Popover, Sheet } from "@rabit/ui"
import { Icon } from "@rabit/ui/icons"
import Link from "next/link"
import { useRef, useState, type CSSProperties, type ReactNode } from "react"
import { type NavigationSearchGroup } from "@/components/navigation-search"
import { useCloseOnMediaMatch } from "@/hooks/use-close-on-media-match"
import {
  resolveWorkspaceForPath,
  useWorkspaceLayoutState,
  workspaceRegistry,
  workspaceSidebarBounds,
  type WorkspaceContentVariant,
  type WorkspaceId,
} from "@/lib/layout"
import { usePathname } from "next/navigation"
import { ApplicationToolbar } from "./application-toolbar"
import { WorkspaceSidebar, WorkspaceSidebarContent } from "./workspace-sidebar"
import { WorkspaceShellProvider } from "./workspace-context"
import "@/styles/application-shell.css"

function WorkspaceBreadcrumb({
  items,
}: {
  items: readonly { label: string; href?: string }[]
}) {
  const [open, setOpen] = useState(false)
  const ancestors = items.slice(1, -1)

  return (
    <Breadcrumb
      label="Workspace breadcrumb"
      items={items.map(({ label, href }) => ({
        label,
        href,
        link: href ? <Link href={href}>{label}</Link> : undefined,
      }))}
      overflow={
        ancestors.length > 0 ? (
          <Popover
            open={open}
            onOpenChange={setOpen}
            className="rabit-ws-breadcrumb-popover"
            trigger={
              <button
                type="button"
                aria-label="Show breadcrumb path"
                className="rabit-ws-breadcrumb-trigger"
              >
                <Icon name="more" size={16} />
              </button>
            }
          >
            <nav aria-label="Parent pages">
              <ol>
                {ancestors.map(({ label, href }, index) => (
                  <li key={index}>
                    {href ? (
                      <Link href={href} onClick={() => setOpen(false)}>
                        <Icon name="book" size={16} />
                        {label}
                      </Link>
                    ) : (
                      <span>
                        <Icon name="folder" size={16} />
                        {label}
                      </span>
                    )}
                  </li>
                ))}
              </ol>
            </nav>
          </Popover>
        ) : undefined
      }
    />
  )
}

export function ApplicationShell({
  workspaceId,
  contentVariant,
  sidebarContent,
  sidebarAriaLabel,
  sidebarResizeLabel,
  hideSidebar = false,
  customSidebarWidth,
  onCustomSidebarResize,
  isDocs = false,
  searchGroups = [],
  searchLabel,
  mobileMenuLabel,
  toolbarActions,
  workspaceTitle,
  workspaceBreadcrumb,
  workspaceActions,
  workspaceHeaderDock,
  showWorkspaceHeader = false,
  secondaryPanel,
  secondaryPanelTitle,
  statusBar,
  skipTargetId = "rabit-workspace-main",
  skipLabel = "Skip to content",
  forceFocusMode = false,
  onExitFocus,
  mobileBackHref,
  mobileDrawerTitle,
  mobileDrawerContent,
  mobileDrawerFooter,
  children,
}: {
  workspaceId?: WorkspaceId
  contentVariant?: WorkspaceContentVariant
  sidebarContent?: ReactNode
  sidebarAriaLabel?: string
  sidebarResizeLabel?: string
  hideSidebar?: boolean
  customSidebarWidth?: number
  onCustomSidebarResize?: (width: number) => void
  isDocs?: boolean
  searchGroups?: readonly NavigationSearchGroup[]
  searchLabel?: string
  mobileMenuLabel?: string
  toolbarActions?: ReactNode
  workspaceTitle?: string
  workspaceBreadcrumb?: readonly { label: string; href?: string }[]
  workspaceActions?: ReactNode
  workspaceHeaderDock?: ReactNode
  showWorkspaceHeader?: boolean
  secondaryPanel?: ReactNode
  secondaryPanelTitle?: string
  statusBar?: ReactNode
  skipTargetId?: string
  skipLabel?: string
  forceFocusMode?: boolean
  onExitFocus?: () => void
  mobileBackHref?: string
  mobileDrawerTitle?: string
  mobileDrawerContent?: ReactNode
  mobileDrawerFooter?: ReactNode
  children: ReactNode
}) {
  const pathname = usePathname()
  const layout = useWorkspaceLayoutState()
  const [drawerOpenAt, setDrawerOpenAt] = useState<string | null>(null)
  const menuButtonRef = useRef<HTMLButtonElement>(null)
  const resolvedWorkspace = workspaceId
    ? workspaceRegistry[workspaceId]
    : resolveWorkspaceForPath(pathname)

  const focusMode = forceFocusMode || layout.focusMode
  const effectiveSidebarHidden = hideSidebar || focusMode
  const activeSidebarWidth = effectiveSidebarHidden
    ? 0
    : layout.sidebarCollapsed
      ? workspaceSidebarBounds.collapsed
      : (customSidebarWidth ?? layout.sidebarWidth)

  const effectiveVariant = contentVariant ?? resolvedWorkspace.contentVariant
  const showSecondary = Boolean(
    secondaryPanel && layout.secondaryPanelOpen && !focusMode,
  )
  const drawerOpen = drawerOpenAt !== null && drawerOpenAt === pathname
  useCloseOnMediaMatch("(min-width: 64rem)", drawerOpen, () =>
    setDrawerOpenAt(null),
  )
  const accessibleDrawerTitle =
    mobileDrawerTitle ??
    (isDocs ? "Documentation navigation" : "Workspace navigation")
  const visibleDrawerTitle = mobileDrawerTitle ?? (isDocs ? "Docs" : "Menu")

  return (
    <WorkspaceShellProvider workspaceId={resolvedWorkspace.id}>
      <div
        className="rabit-app-shell"
        data-workspace={resolvedWorkspace.id}
        data-focus={focusMode || undefined}
        data-sidebar-collapsed={layout.sidebarCollapsed || undefined}
        data-sidebar-hidden={effectiveSidebarHidden || undefined}
        style={
          {
            "--shell-sidebar-width": `${customSidebarWidth ?? layout.sidebarWidth}px`,
            "--active-sidebar-width": `${activeSidebarWidth}px`,
            "--shell-secondary-width": `${layout.secondaryPanelWidth}px`,
          } as CSSProperties
        }
      >
        <a href={`#${skipTargetId}`} className="rabit-skip-link docs-skip">
          {skipLabel}
        </a>

        <ApplicationToolbar
          workspace={resolvedWorkspace}
          isDocs={isDocs}
          searchGroups={searchGroups}
          searchLabel={searchLabel}
          mobileMenuLabel={mobileMenuLabel}
          menuButtonRef={menuButtonRef}
          toolbarActions={toolbarActions}
          onOpenMobileMenu={() => setDrawerOpenAt(pathname)}
          mobileBackHref={mobileBackHref}
          mobileHeaderTitle={workspaceTitle ?? resolvedWorkspace.title}
          hasSecondaryInspector={Boolean(secondaryPanel)}
          onExitFocus={onExitFocus}
        />

        <Sheet
          side="left"
          title={
            <>
              <span aria-hidden="true">{visibleDrawerTitle}</span>
              {visibleDrawerTitle !== accessibleDrawerTitle && (
                <span className="ui-sr-only">{accessibleDrawerTitle}</span>
              )}
            </>
          }
          className="rabit-navigation-sheet rabit-workspace-drawer"
          open={drawerOpen}
          onOpenChange={(open) => {
            setDrawerOpenAt(open ? pathname : null)
            if (!open) {
              window.requestAnimationFrame(() => menuButtonRef.current?.focus())
            }
          }}
        >
          {mobileDrawerContent ? (
            mobileDrawerContent
          ) : (
            <>
              <WorkspaceSidebarContent
                workspace={resolvedWorkspace}
                contextualNav={sidebarContent}
                onNavigate={() => setDrawerOpenAt(null)}
              />
              {mobileDrawerFooter}
            </>
          )}
        </Sheet>

        <div className="rabit-app-body">
          {!effectiveSidebarHidden && (
            <WorkspaceSidebar
              workspace={resolvedWorkspace}
              contextualNav={sidebarContent}
              resizeLabel={sidebarResizeLabel}
              sidebarAriaLabel={sidebarAriaLabel}
              customSidebarWidth={customSidebarWidth}
              onCustomResize={onCustomSidebarResize}
            />
          )}

          <div className="rabit-workspace-outer">
            <div
              id="rabit-workspace-scroll"
              className="rabit-workspace-frame"
              data-native-scrollbar="compact"
              data-variant={effectiveVariant}
            >
              {(showWorkspaceHeader ||
                workspaceBreadcrumb?.length ||
                workspaceActions ||
                workspaceHeaderDock) && (
                <div className="rabit-workspace-header">
                  <div className="rabit-workspace-header-left">
                    <Icon name={resolvedWorkspace.icon} size={16} />
                    {workspaceBreadcrumb?.length ? (
                      <WorkspaceBreadcrumb items={workspaceBreadcrumb} />
                    ) : (
                      <span className="rabit-workspace-header-title">
                        {workspaceTitle ?? resolvedWorkspace.title}
                      </span>
                    )}
                  </div>
                  {workspaceActions && (
                    <div className="rabit-workspace-header-actions">
                      {workspaceActions}
                    </div>
                  )}
                  {workspaceHeaderDock && (
                    <div className="rabit-workspace-header-dock">
                      {workspaceHeaderDock}
                    </div>
                  )}
                </div>
              )}

              <div className="rabit-workspace-split">
                <div
                  id={skipTargetId}
                  tabIndex={-1}
                  className="rabit-workspace-main"
                  data-variant={effectiveVariant}
                >
                  {children}
                </div>

                {showSecondary && (
                  <aside
                    className="rabit-workspace-inspector"
                    aria-label={secondaryPanelTitle ?? "Secondary inspector"}
                  >
                    {secondaryPanelTitle && (
                      <div className="rabit-inspector-head">
                        <span>{secondaryPanelTitle}</span>
                      </div>
                    )}
                    <div className="rabit-inspector-scroll">
                      {secondaryPanel}
                    </div>
                  </aside>
                )}
              </div>

              {statusBar && (
                <footer className="rabit-workspace-statusbar">
                  {statusBar}
                </footer>
              )}
            </div>
          </div>
        </div>
      </div>
    </WorkspaceShellProvider>
  )
}
