"use client"

import {
  clampSidebarWidth,
  documentationSidebar,
  setDocumentationPreferences,
  useContentPreferences,
} from "@rabit/content/preferences"
import {
  Breadcrumb,
  Combobox,
  IconButton,
  Popover,
  SearchInput,
  Sheet,
} from "@rabit/ui"
import { Icon } from "@rabit/ui/icons"
import { AnimatePresence, LazyMotion, domAnimation } from "motion/react"
import * as m from "motion/react-m"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import {
  useEffect,
  useId,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent,
  type ReactNode,
} from "react"
import { EmptyState } from "@/components/feedback"
import { AccountNavAction } from "@/features/identity/components/account-nav-action"
import { useCloseOnMediaMatch } from "@/hooks/use-close-on-media-match"
import {
  containsDocument,
  filterDocumentationTree,
} from "@/lib/docs/navigation"
import type { DocsNavNode, DocsSubject } from "@/lib/docs/types"
import { rabitMotion } from "@/lib/landing/motion"
import { useRabitReducedMotion } from "@/lib/landing/reduced-motion"

type NavigationData = {
  nodes: readonly DocsNavNode[]
  subjects: readonly DocsSubject[]
}

export function DocsBreadcrumbs({
  items,
}: {
  items: readonly { label: string; href?: string }[]
}) {
  const [open, setOpen] = useState(false)
  const ancestors = items.slice(1, -1)

  return (
    <Breadcrumb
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
            className="docs-breadcrumb-popover"
            trigger={
              <button
                type="button"
                aria-label="Show breadcrumb path"
                className="docs-breadcrumb-trigger"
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

export function DocsFrame({ children }: { children: ReactNode }) {
  const { documentation, width } = useContentPreferences()
  return (
    <div
      className="docs-frame"
      data-reading={
        documentation.focus ? "focus" : width === "wide" ? "wide" : "standard"
      }
      data-sidebar-hidden={documentation.sidebarHidden || undefined}
      data-outline-hidden={documentation.outlineHidden || undefined}
      style={
        {
          "--docs-sidebar-width": `var(--studio-sidebar-width, ${documentation.sidebarWidth}px)`,
        } as CSSProperties
      }
    >
      {children}
    </div>
  )
}

type Override = { path: string; groups: Record<string, boolean> }

function Tree({
  nodes,
  pathname,
  filter,
  settings,
  overrides,
  reduced,
  onToggle,
  onCurrentLink,
}: {
  nodes: readonly DocsNavNode[]
  pathname: string
  filter: boolean
  settings: Record<string, boolean>
  overrides: Record<string, boolean>
  reduced: boolean
  onToggle: (id: string, expanded: boolean) => void
  onCurrentLink?: () => void
}) {
  const listId = useId()
  return (
    <ul className="docs-tree">
      {nodes.map((node, index) => {
        const active = node.href === pathname
        const nested = Boolean(node.children?.length)
        const ancestor = !active && containsDocument(node, pathname)
        const open =
          filter ||
          (overrides[node.id] ??
            (active || ancestor || (settings[node.id] ?? true)))
        const childId = listId + "-" + index
        return (
          <li key={node.id}>
            <div
              className="docs-tree-row"
              data-active={active || undefined}
              data-ancestor={ancestor || undefined}
            >
              {node.href ? (
                <Link
                  href={node.href}
                  prefetch={false}
                  aria-current={active ? "page" : undefined}
                  onClick={active ? onCurrentLink : undefined}
                >
                  <Icon name={nested ? "folder" : "book"} size={16} />
                  <span className="docs-nav-title" title={node.title}>
                    {node.title}
                  </span>
                </Link>
              ) : (
                <button
                  type="button"
                  disabled={filter}
                  aria-expanded={open}
                  aria-controls={childId}
                  onClick={() => onToggle(node.id, !open)}
                >
                  <Icon name="folder" size={16} />
                  <span className="docs-nav-title" title={node.title}>
                    {node.title}
                  </span>
                  <Icon name="chevron" size={12} />
                </button>
              )}
              {nested && node.href && (
                <IconButton
                  className="docs-tree-toggle"
                  label={(open ? "Collapse " : "Expand ") + node.title}
                  disabled={filter}
                  aria-expanded={open}
                  aria-controls={childId}
                  onClick={() => onToggle(node.id, !open)}
                >
                  <Icon name="chevron" size={12} />
                </IconButton>
              )}
            </div>
            {node.children?.length ? (
              <div className="docs-tree-children" id={childId} inert={!open}>
                <AnimatePresence initial={false}>
                  {open && (
                    <m.div
                      className="docs-tree-branch"
                      initial={
                        reduced || filter ? false : { height: 0, opacity: 0 }
                      }
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{
                        duration:
                          reduced || filter ? 0 : rabitMotion.duration.standard,
                        ease: rabitMotion.ease.standard,
                      }}
                    >
                      <Tree
                        nodes={node.children}
                        pathname={pathname}
                        filter={filter}
                        settings={settings}
                        overrides={overrides}
                        reduced={reduced}
                        onToggle={onToggle}
                        onCurrentLink={onCurrentLink}
                      />
                    </m.div>
                  )}
                </AnimatePresence>
              </div>
            ) : null}
          </li>
        )
      })}
    </ul>
  )
}

function Navigation({
  nodes,
  subjects,
  onCurrentLink,
}: NavigationData & { onCurrentLink?: () => void }) {
  const pathname = usePathname()
  const router = useRouter()
  const { documentation } = useContentPreferences()
  const [query, setQuery] = useState("")
  const reduced = useRabitReducedMotion()
  const [override, setOverride] = useState<Override>()
  const nav = useRef<HTMLElement>(null)
  const search = useRef<HTMLInputElement>(null)
  const activeSubject = nodes.find((node) => containsDocument(node, pathname))
  const available = activeSubject ? [activeSubject] : nodes
  const matched = filterDocumentationTree(available, query)
  const overrides = override?.path === pathname ? override.groups : {}

  useEffect(() => {
    const bounds = nav.current?.getBoundingClientRect()
    const current = nav.current?.querySelector<HTMLElement>(
      'a[aria-current="page"]',
    )
    if (
      !bounds?.height ||
      !nav.current ||
      !current ||
      !current.getClientRects().length
    )
      return
    const row = current.getBoundingClientRect()
    if (row.top < bounds.top) nav.current.scrollTop += row.top - bounds.top - 10
    if (row.bottom > bounds.bottom)
      nav.current.scrollTop += row.bottom - bounds.bottom + 10
  }, [pathname, query])

  function toggle(id: string, expanded: boolean) {
    const next = { ...overrides, [id]: expanded }
    setOverride({ path: pathname, groups: next })
    setDocumentationPreferences({
      groups: { ...documentation.groups, [id]: expanded },
    })
  }

  return (
    <>
      <div className="docs-nav-controls">
        <p className="docs-rail-heading">Browse docs</p>
        {subjects.length > 0 && (
          <div className="docs-subject">
            <span className="docs-field-label">Subject</span>
            <Combobox
              label="Documentation subject"
              leading={<Icon name="book" size={16} />}
              placeholder="All subjects"
              value={activeSubject?.id ?? ""}
              options={subjects.map(({ id, title, description }) => ({
                value: id,
                label: title,
                description,
              }))}
              onValueChange={(id) => {
                const selected = subjects.find((item) => item.id === id)
                if (selected) {
                  setQuery("")
                  if (selected.href === pathname) onCurrentLink?.()
                  else router.push(selected.href)
                }
              }}
            />
          </div>
        )}
        {nodes.length > 0 && (
          <div className="docs-filter">
            <SearchInput
              ref={search}
              aria-label="Filter navigation"
              placeholder="Filter pages…"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
            {query && (
              <IconButton
                label="Clear navigation filter"
                onClick={() => {
                  setQuery("")
                  search.current?.focus()
                }}
              >
                <Icon name="close" size={16} />
              </IconButton>
            )}
          </div>
        )}
      </div>
      <nav
        className="docs-nav-scroll"
        aria-label="Documentation navigation"
        data-native-scrollbar="compact"
        ref={nav}
      >
        {!query.trim() && (
          <Link
            href="/docs"
            prefetch={false}
            className="docs-overview-link"
            aria-current={pathname === "/docs" ? "page" : undefined}
            onClick={pathname === "/docs" ? onCurrentLink : undefined}
          >
            <Icon name="home" size={16} />
            <span className="docs-nav-title">Overview</span>
          </Link>
        )}
        {matched.length > 0 && <p className="docs-tree-label">Pages</p>}
        {matched.length > 0 ? (
          <LazyMotion features={domAnimation}>
            <Tree
              nodes={matched}
              pathname={pathname}
              filter={Boolean(query.trim())}
              settings={documentation.groups}
              overrides={overrides}
              reduced={reduced}
              onToggle={toggle}
              onCurrentLink={onCurrentLink}
            />
          </LazyMotion>
        ) : (
          query.trim() && (
            <EmptyState
              illustration="no-search-results"
              title="No matching pages"
              description="Try a different page or module name."
            />
          )
        )}
      </nav>
    </>
  )
}

export { Navigation as DocsTreePanel }

export function DocsSidebar(data: NavigationData) {
  const { documentation } = useContentPreferences()
  const starting = useRef({ x: 0, width: 0 })
  const width = useRef(documentation.sidebarWidth)

  function drag(event: PointerEvent<HTMLDivElement>) {
    if (!event.currentTarget.hasPointerCapture(event.pointerId)) return
    width.current = clampSidebarWidth(
      starting.current.width + event.clientX - starting.current.x,
    )
    event.currentTarget
      .closest<HTMLElement>(".docs-frame")
      ?.style.setProperty("--docs-sidebar-width", width.current + "px")
    event.currentTarget.setAttribute("aria-valuenow", String(width.current))
  }

  return (
    <aside
      className="docs-sidebar theme-surface"
      aria-label="Documentation sidebar"
    >
      <Navigation {...data} />
      <div
        className="docs-resize"
        role="separator"
        tabIndex={0}
        aria-orientation="vertical"
        aria-label="Resize documentation sidebar"
        aria-valuemin={documentationSidebar.min}
        aria-valuemax={documentationSidebar.max}
        aria-valuenow={documentation.sidebarWidth}
        onPointerDown={(event) => {
          if (event.button !== 0) return
          starting.current = {
            x: event.clientX,
            width: documentation.sidebarWidth,
          }
          width.current = documentation.sidebarWidth
          event.currentTarget.setPointerCapture(event.pointerId)
        }}
        onPointerMove={drag}
        onLostPointerCapture={() =>
          setDocumentationPreferences({ sidebarWidth: width.current })
        }
        onDoubleClick={() =>
          setDocumentationPreferences({
            sidebarWidth: documentationSidebar.default,
          })
        }
        onKeyDown={(event) => {
          const { key } = event
          if (
            !["ArrowLeft", "ArrowRight", "Home", "End", "Enter"].includes(key)
          )
            return
          event.preventDefault()
          const next =
            key === "Home"
              ? documentationSidebar.min
              : key === "End"
                ? documentationSidebar.max
                : key === "Enter"
                  ? documentationSidebar.default
                  : clampSidebarWidth(
                      documentation.sidebarWidth +
                        (key === "ArrowRight" ? 12 : -12),
                    )
          setDocumentationPreferences({ sidebarWidth: next })
        }}
      />
    </aside>
  )
}

export function DocsMenu({
  repository,
  ...data
}: NavigationData & { repository?: string }) {
  const pathname = usePathname()
  const [openAt, setOpenAt] = useState<string | null>(null)
  const sheetOpen = openAt !== null && openAt === pathname
  useCloseOnMediaMatch("(min-width: 64rem)", sheetOpen, () => setOpenAt(null))

  return (
    <div className="docs-menu">
      <Sheet
        side="left"
        title={
          <>
            <span aria-hidden="true">Docs</span>
            <span className="ui-sr-only">Documentation navigation</span>
          </>
        }
        className="rabit-navigation-sheet docs-menu-sheet"
        open={sheetOpen}
        onOpenChange={(open) => setOpenAt(open ? pathname : null)}
        trigger={
          <IconButton label="Open documentation navigation">
            <Icon name="menu" size={20} />
          </IconButton>
        }
      >
        <Navigation {...data} onCurrentLink={() => setOpenAt(null)} />
        <nav className="docs-menu-platform" aria-label="Platform">
          <AccountNavAction onNavigate={() => setOpenAt(null)} />
          <Link href="/design-system" onClick={() => setOpenAt(null)}>
            <Icon name="folder" size={16} />
            Design system
          </Link>
          {repository && (
            <a href={repository} rel="noreferrer">
              <Icon name="github" size={16} />
              GitHub
            </a>
          )}
        </nav>
      </Sheet>
    </div>
  )
}
