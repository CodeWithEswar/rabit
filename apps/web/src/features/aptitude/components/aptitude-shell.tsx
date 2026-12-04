"use client"

import {
  listPublishedLessonsForTopic,
  TSD_TOPIC_BASE_PATH,
} from "@rabit/aptitude-engine"
import { TruncatedTooltip } from "@rabit/ui"
import { Icon, type IconName } from "@rabit/ui/icons"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react"
import { ApplicationShell } from "@/components/layout/application-shell"
import {
  useLocalStorageValue,
  writeLocalStorageJson,
} from "../hooks/use-client-media-storage"

const SIDEBAR_STORAGE_KEY = "rabit-aptitude-sidebar-groups"

interface AptitudeStaticLink {
  id: string
  label: string
  href: string
  icon: IconName
  exact?: boolean
}

const TOP_CATEGORY_LINKS: readonly AptitudeStaticLink[] = [
  { id: "apt-overview", label: "Overview", href: "/aptitude", icon: "home", exact: true },
  { id: "apt-verbal", label: "Verbal", href: "/aptitude/verbal", icon: "book" },
  {
    id: "apt-non-verbal",
    label: "Non-Verbal",
    href: "/aptitude/non-verbal",
    icon: "analytics",
    exact: true,
  },
]

export function AptitudeSidebarNav({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname()
  const activeRef = useRef<HTMLAnchorElement | null>(null)
  const isTsdRoute = pathname.startsWith(TSD_TOPIC_BASE_PATH)
  const [routeOverride, setRouteOverride] = useState<{ pathname: string; expanded: boolean }>()

  const rawSidebarPrefs = useLocalStorageValue(
    SIDEBAR_STORAGE_KEY,
    JSON.stringify({ "time-speed-distance": true }),
  )
  const storedTsdExpanded = useMemo(() => {
    try {
      const parsed = JSON.parse(rawSidebarPrefs) as Record<string, boolean>
      return typeof parsed["time-speed-distance"] === "boolean"
        ? parsed["time-speed-distance"]
        : true
    } catch {
      return true
    }
  }, [rawSidebarPrefs])

  const tsdExpanded = routeOverride?.pathname === pathname
    ? routeOverride.expanded
    : isTsdRoute || storedTsdExpanded

  useEffect(() => {
    activeRef.current?.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "instant" })
  }, [pathname])

  const toggleTsdGroup = () => {
    setRouteOverride({ pathname, expanded: !tsdExpanded })
    writeLocalStorageJson(SIDEBAR_STORAGE_KEY, {
      "time-speed-distance": !tsdExpanded,
    })
  }

  const lessons = listPublishedLessonsForTopic("time-speed-distance")

  const tsdSubLinks = [
    ...lessons.map((lesson) => ({
      id: lesson.id,
      label: lesson.title,
      href: lesson.href,
      icon: (lesson.order === 1 ? "home" : "book") as IconName,
      exact: true,
    })),
    {
      id: "tsd-formulas",
      label: "Formula Reference",
      href: `${TSD_TOPIC_BASE_PATH}/formulas`,
      icon: "code" as IconName,
      exact: true,
    },
    {
      id: "tsd-visualize",
      label: "Motion Laboratory",
      href: `${TSD_TOPIC_BASE_PATH}/visualize`,
      icon: "play" as IconName,
      exact: true,
    },
    {
      id: "tsd-practice",
      label: "Practice",
      href: `${TSD_TOPIC_BASE_PATH}/practice`,
      icon: "task" as IconName,
      exact: true,
    },
  ]

  return (
    <div className="rabit-ws-sidebar-blocks">
      <div className="rabit-ws-nav-section">
        <span className="rabit-ws-nav-heading">Aptitude</span>
        {TOP_CATEGORY_LINKS.map((item) => {
          const active = item.exact
            ? pathname === item.href
            : pathname === item.href || pathname.startsWith(`${item.href}/`)
          return (
            <Link
              key={item.id}
              ref={active ? activeRef : undefined}
              href={item.href}
              onClick={onNavigate}
              className="rabit-ws-nav-link"
              data-active={active ? "true" : undefined}
              aria-current={active ? "page" : undefined}
            >
              <span className="rabit-ws-nav-left">
                <Icon name={item.icon} size={16} />
                <TruncatedTooltip text={item.label} side="right" />
              </span>
            </Link>
          )
        })}

        <div className="rabit-apt-sidebar-subhead">Quantitative Aptitude</div>
        <Link
          ref={pathname === "/aptitude/non-verbal/quantitative" ? activeRef : undefined}
          href="/aptitude/non-verbal/quantitative"
          onClick={onNavigate}
          className="rabit-ws-nav-link"
          data-active={
            pathname === "/aptitude/non-verbal/quantitative" ? "true" : undefined
          }
          aria-current={
            pathname === "/aptitude/non-verbal/quantitative" ? "page" : undefined
          }
        >
          <span className="rabit-ws-nav-left">
            <Icon name="analytics" size={16} />
            <TruncatedTooltip text="Quantitative overview" side="right" />
          </span>
        </Link>

        <button
          type="button"
          className="rabit-apt-topic-trigger"
          aria-expanded={tsdExpanded}
          onClick={toggleTsdGroup}
        >
          <span className="rabit-ws-nav-left" style={{ minWidth: 0 }}>
            <Icon name="clock" size={16} />
            <TruncatedTooltip text="Time, Speed & Distance" side="right" />
          </span>
          <span className="rabit-apt-topic-chevron">
            <Icon name="chevron" size={16} />
          </span>
        </button>

        {tsdExpanded && (
          <div className="rabit-apt-topic-children">
            {tsdSubLinks.map((sub) => {
              const active = pathname === sub.href
              return (
                <Link
                  key={sub.id}
                  ref={active ? activeRef : undefined}
                  href={sub.href}
                  onClick={onNavigate}
                  className="rabit-ws-nav-link"
                  data-active={active ? "true" : undefined}
                  aria-current={active ? "page" : undefined}
                >
                  <span className="rabit-ws-nav-left" style={{ minWidth: 0 }}>
                    <Icon name={sub.icon} size={16} />
                    <TruncatedTooltip text={sub.label} side="right" />
                  </span>
                </Link>
              )
            })}
          </div>
        )}

        <Link
          ref={pathname.startsWith("/aptitude/reasoning") ? activeRef : undefined}
          href="/aptitude/reasoning"
          onClick={onNavigate}
          className="rabit-ws-nav-link"
          data-active={
            pathname.startsWith("/aptitude/reasoning") ? "true" : undefined
          }
          aria-current={
            pathname.startsWith("/aptitude/reasoning") ? "page" : undefined
          }
        >
          <span className="rabit-ws-nav-left">
            <Icon name="brain" size={16} />
            <TruncatedTooltip text="Reasoning" side="right" />
          </span>
        </Link>
      </div>
    </div>
  )
}

export function AptitudeShell({
  title,
  breadcrumb,
  actions,
  workspaceHeaderDock,
  fullWidth = false,
  secondaryPanel,
  secondaryPanelTitle,
  forceFocusMode = false,
  onExitFocus,
  mobileBackHref = "/aptitude",
  children,
}: {
  title?: string
  breadcrumb?: readonly { label: string; href?: string }[]
  actions?: ReactNode
  workspaceHeaderDock?: ReactNode
  fullWidth?: boolean
  secondaryPanel?: ReactNode
  secondaryPanelTitle?: string
  forceFocusMode?: boolean
  onExitFocus?: () => void
  mobileBackHref?: string
  children: ReactNode
}) {
  return (
    <ApplicationShell
      workspaceId="aptitude"
      workspaceTitle={title}
      workspaceBreadcrumb={breadcrumb}
      workspaceHeaderDock={workspaceHeaderDock}
      toolbarActions={actions}
      showWorkspaceHeader={Boolean(title)}
      sidebarContent={<AptitudeSidebarNav />}
      sidebarAriaLabel="Aptitude navigation"
      sidebarResizeLabel="Resize aptitude navigation"
      mobileMenuLabel="Open aptitude navigation"
      mobileDrawerTitle="Aptitude navigation"
      mobileBackHref={mobileBackHref}
      secondaryPanel={secondaryPanel}
      secondaryPanelTitle={secondaryPanelTitle}
      forceFocusMode={forceFocusMode}
      onExitFocus={onExitFocus}
      skipTargetId="aptitude-main"
    >
      <div className="rabit-apt-root" data-full-width={fullWidth || undefined}>
        {children}
      </div>
    </ApplicationShell>
  )
}
