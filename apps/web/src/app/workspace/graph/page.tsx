import type { Metadata } from "next"
import { KnowledgeGraphView } from "@/features/workspace/components/knowledge-graph-view"
import { requireWorkspacePageAccess } from "@/features/workspace/services/workspace-page-guard"
import {
  getKnowledgeGraphServer,
  mapNotebookRow,
} from "@/features/workspace/services/workspace.server"
import { createSupabaseServerClient } from "@/lib/supabase/server"

export const dynamic = "force-dynamic"

export const metadata: Metadata = {
  title: "Knowledge graph",
}

export default async function WorkspaceGraphPage() {
  const { userId } = await requireWorkspacePageAccess("/workspace/graph")
  const supabase = await createSupabaseServerClient()
  const [graph, nbRes] = await Promise.all([
    getKnowledgeGraphServer(userId),
    supabase
      .from("notebooks")
      .select("*")
      .eq("user_id", userId)
      .is("deleted_at", null)
      .order("sort_order", { ascending: true }),
  ])

  return (
    <KnowledgeGraphView
      graph={graph}
      notebooks={(nbRes.data ?? []).map(mapNotebookRow)}
    />
  )
}
