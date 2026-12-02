import {
  appearancePolicyModes,
  proposalStatuses,
  type AppearancePolicyMode,
  type CloudAppearanceSnapshot,
  type ProposalStatus,
  type ThemeChangeProposal,
  type ThemeRevisionRecord,
} from "@rabit/theme"
import { z } from "zod"

export const updateAppearancePolicySchema = z.object({
  clientId: z.string().trim().min(1).max(120),
  policyMode: z.enum(appearancePolicyModes),
  allowThemeCreation: z.boolean(),
  allowFontChanges: z.boolean(),
  allowWorkspaceChanges: z.boolean(),
  allowDelete: z.boolean(),
})

export type UpdateAppearancePolicyInput = z.infer<
  typeof updateAppearancePolicySchema
>

export const proposalStatusFilterSchema = z.enum(["all", ...proposalStatuses])

export type ProposalStatusFilter = z.infer<typeof proposalStatusFilterSchema>

export interface ThemeMcpConnectionEntry {
  grantId: string | null
  clientId: string
  clientName: string
  grantedScopes: string[]
  lastUsedAt: string | null
  policyMode: AppearancePolicyMode
  allowThemeCreation: boolean
  allowFontChanges: boolean
  allowWorkspaceChanges: boolean
  allowDelete: boolean
  pendingCount: number
}

export interface ThemeMcpUserThemeSummary {
  id: string
  name: string
  baseTheme: string
  revision: number
  updatedAt: string
}

export interface ThemeMcpOverviewPayload {
  activePreferences: CloudAppearanceSnapshot | null
  customThemes: ThemeMcpUserThemeSummary[]
  connections: ThemeMcpConnectionEntry[]
  proposals: ThemeChangeProposal[]
  revisions: ThemeRevisionRecord[]
  totalRevisions: number
  pendingCount: number
}

export type ProposalMutationOutcome =
  | {
      ok: true
      proposal: ThemeChangeProposal
      appliedThemeId: string | null
      newRevision: number
      preferences: CloudAppearanceSnapshot | null
    }
  | {
      ok: false
      status: 404 | 409 | 422 | 500
      code:
        | "NOT_FOUND"
        | "EXPIRED"
        | "CONFLICT"
        | "INVALID_STATE"
        | "VALIDATION_ERROR"
        | "STORAGE_ERROR"
      message: string
    }

export type RevisionRestoreOutcome =
  | {
      ok: true
      revision: ThemeRevisionRecord
      restoredThemeId: string | null
      newRevision: number
      preferences: CloudAppearanceSnapshot | null
    }
  | {
      ok: false
      status: 404 | 422 | 500
      code: "NOT_FOUND" | "VALIDATION_ERROR" | "STORAGE_ERROR"
      message: string
    }

export const POLICY_MODE_LABELS: Record<
  AppearancePolicyMode,
  {
    label: string
    description: string
    badgeTone: "note" | "information" | "warning"
  }
> = {
  read_only: {
    label: "Read-only",
    description:
      "AI clients can inspect active tokens and contrast without proposing edits.",
    badgeTone: "note",
  },
  preview_only: {
    label: "Preview-only",
    description:
      "AI clients can stage isolated preview snapshots, not approval proposals.",
    badgeTone: "note",
  },
  review_required: {
    label: "Review required",
    description:
      "Every proposed appearance change requires explicit review and approval here.",
    badgeTone: "information",
  },
  auto_low_risk: {
    label: "Auto-apply low risk",
    description:
      "Safe edits passing WCAG checks apply automatically; deletions always require approval.",
    badgeTone: "warning",
  },
}

export const PROPOSAL_STATUS_META: Record<
  ProposalStatus,
  {
    label: string
    tone: "note" | "information" | "success" | "warning" | "danger"
  }
> = {
  preview: { label: "Preview", tone: "note" },
  pending: { label: "Pending review", tone: "warning" },
  approved: { label: "Approved", tone: "information" },
  applied: { label: "Applied", tone: "success" },
  rejected: { label: "Rejected", tone: "note" },
  expired: { label: "Expired", tone: "note" },
  conflicted: { label: "Conflict", tone: "danger" },
  failed: { label: "Failed", tone: "danger" },
}
