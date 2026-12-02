import type { Metadata } from "next"
import { ApplicationShell } from "@/components/layout/application-shell"
import { SearchPageClient } from "@/features/search/components/search-page-client"
import { getServerIdentityContext } from "@/features/identity/identity.server"
import {
  executeServerSearch,
  getSearchIndexSubjects,
} from "@/lib/search/index.server"
import type { SearchMode } from "@/features/search/types"
import "./search.css"

export const dynamic = "force-dynamic"

export const metadata: Metadata = {
  title: "Search · Rabit",
  description:
    "Search Rabit documentation, component references, Theme Studio palettes, MCP capabilities, and workspace commands.",
  robots: { index: false, follow: true },
}

const VALID_MODES = new Set<SearchMode>([
  "all",
  "docs",
  "commands",
  "themes",
  "mcp",
])

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; mode?: string; subject?: string }>
}) {
  const params = await searchParams
  const q = typeof params.q === "string" ? params.q.slice(0, 160) : ""
  const mode =
    params.mode && VALID_MODES.has(params.mode as SearchMode)
      ? (params.mode as SearchMode)
      : "all"
  const subject =
    typeof params.subject === "string" ? params.subject.slice(0, 64) : undefined

  let authenticated = false
  try {
    const identity = await getServerIdentityContext()
    authenticated = identity.state === "authenticated"
  } catch {
    authenticated = false
  }

  const initialPayload = executeServerSearch({
    query: q,
    mode,
    subject,
    limit: 32,
    authenticated,
  })

  const subjects = getSearchIndexSubjects().map((sub) => ({
    id: sub.id,
    title: sub.title,
  }))

  return (
    <ApplicationShell
      workspaceId="search"
      showWorkspaceHeader
      workspaceTitle="Search Workspace"
      workspaceBreadcrumb={[
        { label: "Workspace", href: "/docs" },
        { label: "Search" },
      ]}
      mobileBackHref="/docs"
    >
      <SearchPageClient
        initialQuery={q}
        initialMode={mode}
        initialSubject={subject}
        initialServerResults={initialPayload.results}
        initialLatencyMs={initialPayload.latencyMs}
        subjects={subjects}
        authenticated={authenticated}
      />
    </ApplicationShell>
  )
}
