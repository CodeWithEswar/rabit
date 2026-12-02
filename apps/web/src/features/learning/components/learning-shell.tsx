"use client"

import { Icon, type IconName } from "@rabit/ui/icons"
import Link from "next/link"
import { usePathname } from "next/navigation"
import type { ReactNode } from "react"
import { ApplicationShell } from "@/components/layout/application-shell"
import type { EnrichedRoadmapCard } from "../types"

interface LearningNavEntry {
  label: string
  href: string
  icon: IconName
  exact?: boolean
}

const LEARNING_NAV_ITEMS: readonly LearningNavEntry[] = [
  { label: "Overview", href: "/learning", icon: "home", exact: true },
  { label: "Roadmaps", href: "/learning/roadmaps", icon: "roadmap" },
  { label: "Skill tree", href: "/learning/skills", icon: "graph" },
  { label: "Progression", href: "/learning/progression", icon: "award" },
  { label: "Achievements", href: "/learning/achievements", icon: "sparkles" },
  { label: "Objectives", href: "/learning/quests", icon: "target" },
  { label: "Streaks", href: "/learning/streaks", icon: "flame" },
  { label: "Revision", href: "/learning/revision", icon: "refresh" },
  { label: "Analytics", href: "/learning/analytics", icon: "analytics" },
]

export function LearningShell({
  title,
  breadcrumb,
  actions,
  roadmaps = [],
  dueRevisionsCount = 0,
  continueHref = "/learning/roadmaps",
  secondaryPanel,
  secondaryPanelTitle,
  forceFocusMode = false,
  onExitFocus,
  mobileBackHref = "/learning",
  children,
}: {
  title?: string
  breadcrumb?: readonly { label: string; href?: string }[]
  actions?: ReactNode
  roadmaps?: readonly EnrichedRoadmapCard[]
  dueRevisionsCount?: number
  continueHref?: string
  secondaryPanel?: ReactNode
  secondaryPanelTitle?: string
  forceFocusMode?: boolean
  onExitFocus?: () => void
  mobileBackHref?: string
  children: ReactNode
}) {
  const pathname = usePathname()

  const isActive = (entry: LearningNavEntry) =>
    entry.exact
      ? pathname === entry.href
      : pathname === entry.href || pathname.startsWith(`${entry.href}/`)

  const enrolledRoadmaps = roadmaps.filter(
    (r) =>
      r.enrollment &&
      (r.enrollment.status === "active" || r.enrollment.status === "completed"),
  )

  const sidebarNav = (
    <div className="rabit-ws-sidebar-blocks">
      <div className="rabit-ws-nav-section">
        <span className="rabit-ws-nav-heading">Learning</span>
        {LEARNING_NAV_ITEMS.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className="rabit-ws-nav-link"
            data-active={isActive(item) ? "true" : undefined}
          >
            <span className="rabit-ws-nav-left">
              <Icon name={item.icon} size={16} />
              <span>{item.label}</span>
            </span>
            {item.href === "/learning/revision" && dueRevisionsCount > 0 && (
              <span className="rabit-ws-nav-badge">{dueRevisionsCount}</span>
            )}
          </Link>
        ))}
      </div>

      <div className="rabit-ws-nav-section">
        <span className="rabit-ws-nav-heading">My roadmaps</span>
        {enrolledRoadmaps.length === 0 ? (
          <Link href="/learning/roadmaps" className="rabit-ws-nav-link">
            <span className="rabit-ws-nav-left">
              <Icon name="plus" size={16} />
              <span>Enroll in a roadmap</span>
            </span>
          </Link>
        ) : (
          enrolledRoadmaps.map((item) => (
            <Link
              key={item.roadmap.id}
              href={`/learning/roadmaps/${item.roadmap.id}`}
              className="rabit-ws-nav-link"
              data-active={
                pathname === `/learning/roadmaps/${item.roadmap.id}`
                  ? "true"
                  : undefined
              }
            >
              <span className="rabit-ws-nav-left">
                <Icon name="roadmap" size={16} />
                <span>{item.roadmap.title}</span>
              </span>
              <span className="rabit-ws-nav-badge">
                {item.evaluation.completionPercentage}%
              </span>
            </Link>
          ))
        )}
      </div>

      <div className="rabit-ws-nav-section">
        <span className="rabit-ws-nav-heading">Quick access</span>
        <Link href={continueHref} className="rabit-ws-nav-link">
          <span className="rabit-ws-nav-left">
            <Icon name="play" size={16} />
            <span>Continue learning</span>
          </span>
        </Link>
        <Link href="/learning/quests" className="rabit-ws-nav-link">
          <span className="rabit-ws-nav-left">
            <Icon name="target" size={16} />
            <span>Today&apos;s objectives</span>
          </span>
        </Link>
        <Link href="/learning/revision" className="rabit-ws-nav-link">
          <span className="rabit-ws-nav-left">
            <Icon name="refresh" size={16} />
            <span>Due revisions</span>
          </span>
        </Link>
      </div>
    </div>
  )

  return (
    <ApplicationShell
      workspaceId="learning"
      workspaceTitle={title ?? "Learning & Roadmaps"}
      workspaceBreadcrumb={breadcrumb}
      workspaceActions={actions}
      showWorkspaceHeader
      sidebarContent={sidebarNav}
      sidebarAriaLabel="Learning hub navigation"
      sidebarResizeLabel="Resize learning navigation sidebar"
      mobileMenuLabel="Open learning navigation"
      mobileDrawerTitle="Learning navigation"
      mobileBackHref={mobileBackHref}
      secondaryPanel={secondaryPanel}
      secondaryPanelTitle={secondaryPanelTitle}
      forceFocusMode={forceFocusMode}
      onExitFocus={onExitFocus}
    >
      {children}
    </ApplicationShell>
  )
}
