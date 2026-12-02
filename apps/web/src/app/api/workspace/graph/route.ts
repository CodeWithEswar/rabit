import {
  getKnowledgeGraphServer,
  noStoreJson,
  requireWorkspaceApiAuth,
} from "@/features/workspace/services/workspace.server"

export async function GET() {
  const auth = await requireWorkspaceApiAuth("ws:graph", 60)
  if (!auth.ok) return auth.response

  const graph = await getKnowledgeGraphServer(auth.userId)
  return noStoreJson({ graph })
}
