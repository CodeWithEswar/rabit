import type { ReactNode } from "react"
import { DesignNavigation } from "@/components/design-system/controls"
import { ApplicationShell } from "@/components/layout/application-shell"
import { designEntries } from "@/lib/design-system/source"
import "@rabit/content/styles.css"
import "@/components/design-system/reference.css"

export default function DesignSystemLayout({
  children,
}: {
  children: ReactNode
}) {
  const groups = designEntries()
  return (
    <ApplicationShell
      workspaceId="design-system"
      searchGroups={groups}
      searchLabel="Search components"
      mobileMenuLabel="Open component navigation"
      sidebarAriaLabel="Design system navigation"
      sidebarResizeLabel="Resize design system sidebar"
      sidebarContent={<DesignNavigation groups={groups} />}
      mobileDrawerTitle="Design system"
      mobileBackHref="/design-system"
      skipTargetId="reference-content"
      skipLabel="Skip to reference"
    >
      <div className="ds-reference">
        <div className="ds-shell">{children}</div>
      </div>
    </ApplicationShell>
  )
}
