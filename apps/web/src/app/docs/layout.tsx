import type { ReactNode } from "react"
import { DocsWorkspaceShell } from "@/components/docs/docs-workspace-shell"
import { repository } from "@/lib/docs/site"
import {
  docsNavigation,
  docsSearchPages,
  docsSubjects,
} from "@/lib/docs/source"
import "@rabit/content/styles.css"
import "katex/dist/katex.min.css"
import "@/styles/docs-shell.css"
import "@/styles/docs-print.css"
import "@/styles/algorithms.css"

export default function DocsLayout({ children }: { children: ReactNode }) {
  return (
    <DocsWorkspaceShell
      nodes={docsNavigation}
      subjects={docsSubjects}
      searchPages={docsSearchPages}
      repository={repository}
    >
      {children}
    </DocsWorkspaceShell>
  )
}
