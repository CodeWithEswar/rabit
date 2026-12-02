import type { Metadata } from "next"
import { WorkspaceDashboard } from "@/features/workspace/components/workspace-dashboard"
import { requireWorkspacePageAccess } from "@/features/workspace/services/workspace-page-guard"
import { getWorkspaceSummaryServer } from "@/features/workspace/services/workspace.server"

export const dynamic = "force-dynamic"

export const metadata: Metadata = {
  title: "Learning Workspace",
  description:
    "Personal CS learning dashboard, notes, bookmarks, highlights, and study activity.",
}

export default async function WorkspaceOverviewPage() {
  const { userId, displayName } = await requireWorkspacePageAccess("/workspace")
  const summary = await getWorkspaceSummaryServer(userId, "12m")

  return <WorkspaceDashboard displayName={displayName} initialSummary={summary} />
}
