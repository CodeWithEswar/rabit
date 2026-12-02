import type { Metadata } from "next"
import { NotebooksExplorerView } from "@/features/workspace/components/notebooks-explorer"
import { requireWorkspacePageAccess } from "@/features/workspace/services/workspace-page-guard"
import { getNotebookTreeDataServer } from "@/features/workspace/services/workspace.server"

export const dynamic = "force-dynamic"

export const metadata: Metadata = {
  title: "Notebooks",
  description: "Personal technical notebooks, folders, and Markdown notes.",
}

export default async function WorkspaceNotebooksPage() {
  const { userId } = await requireWorkspacePageAccess("/workspace/notebooks")
  const data = await getNotebookTreeDataServer(userId)

  return (
    <NotebooksExplorerView
      initialNotebooks={data.notebooks}
      initialFolders={data.folders}
      initialNotes={data.notes}
    />
  )
}
