import type { DocumentationService } from "../../content-index"
import type { CapabilityRegistry } from "../../contracts"
import type { WorkspaceMcpAdapter } from "./adapter"
import { registerBookmarksCollectionsAndHighlightsTools } from "./bookmarks-collections-highlights-tools"
import { registerLearningManagementTools } from "./learning-management-tools"
import { registerNotesAndNotebooksTools } from "./notes-notebooks-tools"
import { registerWorkspaceResourcesAndPrompts } from "./resources-prompts"
import { registerStudyManagementTools } from "./study-management-tools"

export {
  createDiscoveryWorkspaceAdapter,
  requireWorkspaceActor,
  type WorkspaceMcpAdapter,
  type WorkspaceOverviewSnapshot,
} from "./adapter"

export function registerWorkspaceCapabilities(
  registry: CapabilityRegistry,
  workspaceAdapter?: WorkspaceMcpAdapter,
  docsService?: DocumentationService,
): void {
  registerNotesAndNotebooksTools(registry, workspaceAdapter)
  registerBookmarksCollectionsAndHighlightsTools(registry, workspaceAdapter)
  registerLearningManagementTools(registry, workspaceAdapter, docsService)
  registerStudyManagementTools(registry, workspaceAdapter)
  registerWorkspaceResourcesAndPrompts(registry, workspaceAdapter)
}
