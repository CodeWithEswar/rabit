import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { NotebooksExplorerView } from "@/features/workspace/components/notebooks-explorer"
import { parseUuidParam } from "@/features/workspace/services/api-helpers"
import { requireWorkspacePageAccess } from "@/features/workspace/services/workspace-page-guard"
import { getNotebookTreeDataServer } from "@/features/workspace/services/workspace.server"

export const dynamic = "force-dynamic"

export const metadata: Metadata = {
  title: "Notebook",
}

export default async function WorkspaceNotebookDetailPage({
  params,
}: {
  params: Promise<{ notebookId: string }>
}) {
  const rawId = (await params).notebookId
  const notebookId = parseUuidParam(rawId)
  if (!notebookId) notFound()

  const { userId } = await requireWorkspacePageAccess(
    `/workspace/notebooks/${notebookId}`,
  )
  const data = await getNotebookTreeDataServer(userId, notebookId)
  if (!data.notebooks.some((n) => n.id === notebookId)) notFound()

  return (
    <NotebooksExplorerView
      initialNotebooks={data.notebooks}
      initialFolders={data.folders}
      initialNotes={data.notes}
      activeNotebookId={notebookId}
    />
  )
}
