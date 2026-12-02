"use client"

import {
  setDocumentationPreferences,
  useContentPreferences,
} from "@rabit/content/preferences"
import { Icon } from "@rabit/ui/icons"
import Link from "next/link"
import type { ReactNode } from "react"
import { ApplicationShell } from "@/components/layout/application-shell"
import { DocsFrame, DocsTreePanel } from "@/components/docs/navigation"
import { DocsPreferences } from "@/components/docs/preferences"
import type { DocsNavNode, DocsSubject } from "@/lib/docs/types"

export function DocsWorkspaceShell({
  nodes,
  subjects,
  searchPages,
  repository,
  children,
}: {
  nodes: readonly DocsNavNode[]
  subjects: readonly DocsSubject[]
  searchPages: readonly {
    title: string
    href: string
    description?: string
  }[]
  repository?: string
  children: ReactNode
}) {
  const { documentation } = useContentPreferences()

  return (
    <ApplicationShell
      workspaceId="knowledge"
      isDocs
      searchGroups={[{ label: "Documentation", pages: [...searchPages] }]}
      sidebarAriaLabel="Documentation sidebar"
      sidebarResizeLabel="Resize documentation sidebar"
      hideSidebar={documentation.sidebarHidden || documentation.focus}
      forceFocusMode={documentation.focus}
      onExitFocus={() => setDocumentationPreferences({ focus: false })}
      customSidebarWidth={documentation.sidebarWidth}
      onCustomSidebarResize={(sidebarWidth) =>
        setDocumentationPreferences({ sidebarWidth })
      }
      mobileBackHref="/docs"
      skipTargetId="docs-main"
      toolbarActions={
        <>
          {repository && (
            <a
              href={repository}
              rel="noreferrer"
              className="ui-button ui-secondary docs-repository"
              aria-label="Rabit on GitHub"
            >
              <Icon name="github" size={16} />
            </a>
          )}
          <DocsPreferences />
        </>
      }
      sidebarContent={<DocsTreePanel nodes={nodes} subjects={subjects} />}
      mobileDrawerFooter={
        <nav
          className="rabit-sidebar-footer docs-menu-platform"
          aria-label="Platform"
        >
          <Link href="/design-system" className="rabit-nav-item">
            <Icon name="code" size={16} />
            <span className="rabit-nav-label">Design system</span>
          </Link>
          {repository && (
            <a href={repository} rel="noreferrer" className="rabit-nav-item">
              <Icon name="github" size={16} />
              <span className="rabit-nav-label">GitHub</span>
            </a>
          )}
        </nav>
      }
    >
      <DocsFrame>
        <div className="docs-shell-grid">
          <main id="docs-main" tabIndex={-1}>
            {children}
          </main>
        </div>
        <footer className="docs-footer">
          <Link href="/docs">Rabit Documentation</Link>
          <span>Learn. Build. Evolve.</span>
        </footer>
      </DocsFrame>
    </ApplicationShell>
  )
}
