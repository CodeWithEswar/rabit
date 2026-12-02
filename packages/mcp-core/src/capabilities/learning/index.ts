import type { CapabilityRegistry } from "../../contracts"
import type { LearningMcpAdapter } from "./adapter"
import { registerLearningResourcesAndPrompts } from "./resources-prompts"
import { registerLearningCapabilitiesTools } from "./tools"

export {
  createDiscoveryLearningAdapter,
  requireLearningActor,
  type LearningMcpAdapter,
  type LearningMcpProgressionSummary,
} from "./adapter"

export function registerLearningCapabilities(
  registry: CapabilityRegistry,
  learningAdapter?: LearningMcpAdapter,
): void {
  registerLearningCapabilitiesTools(registry, learningAdapter)
  registerLearningResourcesAndPrompts(registry, learningAdapter)
}
