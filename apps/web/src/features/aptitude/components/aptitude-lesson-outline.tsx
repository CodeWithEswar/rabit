"use client"

import type { TOCItemType } from "fumadocs-core/toc"
import { CopyMarkdown } from "@/components/docs/actions"
import { DocsOutline } from "@/components/docs/outline"
import { useMediaQueryMatch } from "../hooks/use-client-media-storage"

export function AptitudeLessonOutline({
  items,
  source,
  placement,
}: {
  items: readonly TOCItemType[]
  source?: string
  placement: "header" | "article"
}) {
  const mobile = useMediaQueryMatch("(max-width: 63.999rem)")
  const inHeader = placement === "header"
  if (items.length > 0 && inHeader !== mobile) return null

  return (
    <aside
      className={inHeader ? "rabit-apt-header-outline" : "docs-outline"}
      data-page-outline={inHeader || undefined}
      data-dock={(!inHeader && items.length > 0) || undefined}
      aria-label="Article outline and utilities"
    >
      <DocsOutline items={items} dockBelowWorkspaceHeader />
      {source && (
        <div
          role="group"
          aria-label="Article utilities"
          className="docs-utilities"
        >
          <CopyMarkdown source={source} />
        </div>
      )}
    </aside>
  )
}
