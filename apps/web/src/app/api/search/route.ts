import { isMfaGateState } from "@rabit/auth"
import type { IconName } from "@rabit/ui/icons"
import { NextResponse, type NextRequest } from "next/server"
import { z } from "zod"
import { getServerIdentityContext } from "@/features/identity/identity.server"
import type { SearchItem } from "@/features/search/types"
import { executeServerSearch } from "@/lib/search/index.server"
import { createSupabaseServerClient } from "@/lib/supabase/server"

const searchQuerySchema = z.object({
  q: z.string().max(160).default(""),
  mode: z.enum(["all", "docs", "commands", "themes", "mcp"]).default("all"),
  subject: z.string().trim().max(64).optional(),
  limit: z.coerce.number().int().min(1).max(50).default(24),
})

const workspaceIconMap: Record<string, IconName> = {
  note: "note",
  notebook: "notebook",
  bookmark: "bookmark",
  collection: "collections",
  highlight: "highlight",
  task: "calendar",
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const parsed = searchQuerySchema.safeParse({
    q: searchParams.get("q") ?? "",
    mode: searchParams.get("mode") ?? "all",
    subject: searchParams.get("subject") ?? undefined,
    limit: searchParams.get("limit") ?? 24,
  })

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid search query parameters." },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    )
  }

  let authenticated = false
  let mfaVerified = false
  try {
    const identity = await getServerIdentityContext()
    authenticated = identity.state === "authenticated"
    mfaVerified =
      authenticated &&
      !isMfaGateState(identity.state) &&
      identity.currentAssurance === "aal2"
  } catch {
    authenticated = false
    mfaVerified = false
  }

  const payload = executeServerSearch({
    query: parsed.data.q,
    mode: parsed.data.mode,
    subject: parsed.data.subject,
    limit: parsed.data.limit,
    authenticated,
  })

  if (
    mfaVerified &&
    parsed.data.mode === "all" &&
    !parsed.data.subject &&
    parsed.data.q.trim().length > 0
  ) {
    try {
      const supabase = await createSupabaseServerClient()
      const { data: wsHits } = await supabase.rpc("workspace_search_private", {
        p_query: parsed.data.q.trim(),
        p_limit: 8,
      })

      if (wsHits && wsHits.length > 0) {
        const mappedHits: SearchItem[] = wsHits.map((hit) => ({
          id: `ws:${hit.resource_type}:${hit.resource_id}`,
          kind: "workspace-item",
          domain: "workspace",
          title: hit.title,
          subtitle: hit.subtitle,
          description: hit.excerpt || hit.subtitle,
          href: hit.href,
          breadcrumb: `Workspace / ${hit.subtitle}`,
          category: "Personal Workspace",
          icon: workspaceIconMap[hit.resource_type] ?? "note",
          score: 38 + Math.round((hit.rank ?? 0.5) * 12),
          badges: ["Private", hit.resource_type],
          requiresAuth: true,
          preview: {
            summary: hit.excerpt || `Open private ${hit.resource_type} in your workspace.`,
            tags: ["Private workspace", hit.resource_type],
          },
        }))

        const merged = [...mappedHits, ...payload.results]
          .sort((a, b) => b.score - a.score || a.title.localeCompare(b.title))
          .slice(0, parsed.data.limit)

        return NextResponse.json(
          {
            ...payload,
            results: merged,
            totalMatched: payload.totalMatched + mappedHits.length,
          },
          { headers: { "Cache-Control": "no-store" } },
        )
      }
    } catch {
      // Fail closed on private search enrichment without blocking public search.
    }
  }

  return NextResponse.json(payload, {
    headers: {
      "Cache-Control": mfaVerified
        ? "no-store"
        : "private, max-age=10, stale-while-revalidate=30",
    },
  })
}
