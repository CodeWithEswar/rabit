import type { CapabilityRegistry } from "../contracts"
import type { ThemeStudioDataAdapter } from "./themes/adapter"
import { registerThemeManagementTools } from "./themes/management-tools"
import { registerColorAndTypographyTools } from "./themes/color-typography-tools"
import { registerWorkspaceAndAccessibilityTools } from "./themes/workspace-a11y-tools"
import { registerProposalRevisionResourcesAndPrompts } from "./themes/proposal-revision-tools"

export {
  createDiscoveryThemeAdapter,
  type ConnectionAppearancePolicy,
  type CreateProposalInput,
  type DirectApplyInput,
  type ThemeStudioDataAdapter,
  type UserThemeRecord,
} from "./themes/adapter"

export {
  coerceThemeConfiguration,
  mapPreferenceRow,
  mapProposalRow,
  mapRevisionRow,
  mapThemeRow,
  type PolicyRow,
  type PreferenceRow,
  type ProposalRow,
  type RevisionRow,
  type ThemeRow,
} from "./themes/mappers"

export function registerThemeCapabilities(
  registry: CapabilityRegistry,
  themeAdapter?: ThemeStudioDataAdapter,
): void {
  registerThemeManagementTools(registry, themeAdapter)
  registerColorAndTypographyTools(registry, themeAdapter)
  registerWorkspaceAndAccessibilityTools(registry, themeAdapter)
  registerProposalRevisionResourcesAndPrompts(registry, themeAdapter)
}
