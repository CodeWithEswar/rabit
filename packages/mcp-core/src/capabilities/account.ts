import { z } from "zod"
import { McpPolicyError, type CapabilityRegistry } from "../contracts"

export interface AccountProfileSummary {
  username: string | null
  displayName: string
  bio: string | null
  experience: string | null
  avatarPublicId: string
  avatarVersion: number | null
}

export interface UserThemeSummary {
  id: string
  name: string
  baseTheme: string
  revision: number
  updatedAt: string
}

export interface ActiveThemeSummary {
  appearanceMode: string
  activeCustomThemeId: string | null
  builtinThemeKey: string | null
  systemLightThemeKey: string
  systemDarkThemeKey: string
  interfaceFontKey: string | null
  readingFontKey: string | null
  codeFontKey: string | null
  density: string
  revision: number
}

export interface AccountDataAdapter {
  isConfigured(): boolean
  getProfile(userId: string): Promise<AccountProfileSummary | null>
  listThemes?: (userId: string) => Promise<readonly UserThemeSummary[]>
  getActiveTheme?: (userId: string) => Promise<ActiveThemeSummary | null>
}

export function registerAccountCapabilities(
  registry: CapabilityRegistry,
  accountAdapter?: AccountDataAdapter,
): void {
  const isAvailable = () => Boolean(accountAdapter?.isConfigured())

  registry.registerTool({
    name: "get_profile",
    title: "Get Authenticated Rabit Profile",
    description:
      "Retrieve the authenticated user's public Rabit profile fields and opaque avatar reference. Requires an OAuth 2.1 token with profile:read scope.",
    domain: "profile",
    policy: {
      visibility: "authenticated",
      scopes: ["profile:read"],
      operation: "read",
    },
    annotations: {
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
    available: isAvailable,
    inputSchema: z.object({}),
    outputSchema: z.object({
      username: z.string().nullable(),
      displayName: z.string(),
      bio: z.string().nullable(),
      experience: z.string().nullable(),
      avatarPublicId: z.string(),
      avatarVersion: z.number().int().nullable(),
    }),
    handler: async (_input, ctx) => {
      if (!accountAdapter || !ctx.request.principal.userId) {
        throw new McpPolicyError("UNAUTHENTICATED", "Sign in required.", 401)
      }
      const profile = await accountAdapter.getProfile(
        ctx.request.principal.userId,
      )
      if (!profile) {
        throw new McpPolicyError("NOT_FOUND", "Profile not found.", 404)
      }
      return profile
    },
  })

  registry.registerResource({
    name: "user_profile",
    uri: "rabit://user/profile",
    title: "Authenticated Rabit Profile",
    description:
      "Private Rabit profile JSON for the authenticated OAuth 2.1 user.",
    mimeType: "application/json",
    domain: "profile",
    policy: {
      visibility: "authenticated",
      scopes: ["profile:read"],
      operation: "read",
    },
    available: isAvailable,
    read: async (ctx) => {
      if (!accountAdapter || !ctx.request.principal.userId) {
        throw new McpPolicyError("UNAUTHENTICATED", "Sign in required.", 401)
      }
      const profile = await accountAdapter.getProfile(
        ctx.request.principal.userId,
      )
      if (!profile) {
        throw new McpPolicyError("NOT_FOUND", "Profile not found.", 404)
      }
      return {
        text: JSON.stringify(profile, null, 2),
        mimeType: "application/json",
      }
    },
  })
}
