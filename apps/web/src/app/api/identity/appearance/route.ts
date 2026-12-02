import { appearanceSyncSchema, isMfaGateState } from "@rabit/auth"
import type { Json } from "@rabit/database"
import { appError } from "@rabit/foundation/contracts"
import { preset, themeSchema } from "@rabit/theme"
import { NextResponse, type NextRequest } from "next/server"
import { z } from "zod"
import { getServerIdentityContext } from "@/features/identity/identity.server"
import { recordThemeRevisionServer } from "@/features/theme-studio/mcp/server"
import { createSupabaseServerClient } from "@/lib/supabase/server"

const syncPayloadSchema = z.object({
  preferences: appearanceSyncSchema,
  customThemes: z.array(themeSchema).max(80).optional(),
  favoriteBuiltins: z.array(z.string().max(64)).max(120).optional(),
  force: z.boolean().optional(),
})

export async function GET() {
  const identity = await getServerIdentityContext()
  if (!identity.user) {
    return NextResponse.json(
      { error: appError("UNAUTHENTICATED") },
      { status: 401, headers: { "Cache-Control": "no-store" } },
    )
  }
  if (isMfaGateState(identity.state)) {
    return NextResponse.json(
      { error: appError("FORBIDDEN") },
      { status: 403, headers: { "Cache-Control": "no-store" } },
    )
  }

  return NextResponse.json(
    {
      preferences: identity.appearance,
      customThemes: identity.customThemes,
      favoriteThemes: identity.favoriteThemes,
    },
    { headers: { "Cache-Control": "no-store" } },
  )
}

export async function PUT(request: NextRequest) {
  const identity = await getServerIdentityContext()
  if (!identity.user) {
    return NextResponse.json(
      { error: appError("UNAUTHENTICATED") },
      { status: 401, headers: { "Cache-Control": "no-store" } },
    )
  }
  if (isMfaGateState(identity.state)) {
    return NextResponse.json(
      { error: appError("FORBIDDEN") },
      { status: 403, headers: { "Cache-Control": "no-store" } },
    )
  }

  const body = await request.json().catch(() => null)
  const parsed = syncPayloadSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      { error: appError("VALIDATION_ERROR") },
      { status: 422, headers: { "Cache-Control": "no-store" } },
    )
  }

  const supabase = await createSupabaseServerClient()
  const uid = identity.user.id
  const { preferences, customThemes, favoriteBuiltins, force } = parsed.data
  const currentRevision = identity.appearance?.revision ?? 1

  if (!force && preferences.expectedRevision !== currentRevision) {
    return NextResponse.json(
      {
        error: appError("CONFLICT"),
        serverRevision: currentRevision,
      },
      { status: 409, headers: { "Cache-Control": "no-store" } },
    )
  }

  const idMap = new Map<string, string>()
  if (customThemes?.length) {
    const existingByName = new Map(
      identity.customThemes.map((row) => [row.name, row]),
    )
    for (const theme of customThemes) {
      const isUuid =
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
          theme.id,
        )
      const existing = isUuid
        ? identity.customThemes.find((row) => row.id === theme.id)
        : existingByName.get(theme.name)

      if (existing) {
        const { data: updated } = await supabase
          .from("user_themes")
          .update({
            name: theme.name,
            base_theme: theme.baseTheme,
            configuration: theme as unknown as Json,
            revision: existing.revision + 1,
          })
          .eq("id", existing.id)
          .eq("user_id", uid)
          .select("id")
          .single()
        if (updated) idMap.set(theme.id, updated.id)
      } else {
        const { data: inserted } = await supabase
          .from("user_themes")
          .insert({
            user_id: uid,
            name: theme.name,
            base_theme: theme.baseTheme,
            schema_version: 1,
            configuration: theme as unknown as Json,
            revision: 1,
          })
          .select("id")
          .single()
        if (inserted) idMap.set(theme.id, inserted.id)
      }
    }
  }

  if (favoriteBuiltins) {
    await supabase
      .from("user_theme_favorites")
      .delete()
      .eq("user_id", uid)
      .eq("theme_kind", "builtin")
    if (favoriteBuiltins.length > 0) {
      await supabase.from("user_theme_favorites").insert(
        Array.from(new Set(favoriteBuiltins)).map((builtin_theme_key) => ({
          user_id: uid,
          theme_kind: "builtin",
          builtin_theme_key,
        })),
      )
    }
  }

  const nextRevision = currentRevision + 1
  const resolvedCustomId = preferences.activeCustomThemeId
    ? (idMap.get(preferences.activeCustomThemeId) ??
      preferences.activeCustomThemeId)
    : null

  const { data: updatedPrefs, error: updateError } = await supabase
    .from("user_appearance_preferences")
    .upsert(
      {
        user_id: uid,
        appearance_mode: preferences.appearanceMode,
        active_custom_theme_id: resolvedCustomId,
        builtin_theme_key: preferences.builtinThemeKey,
        system_light_theme_key: preferences.systemLightThemeKey,
        system_dark_theme_key: preferences.systemDarkThemeKey,
        interface_font_key: preferences.interfaceFontKey,
        reading_font_key: preferences.readingFontKey,
        code_font_key: preferences.codeFontKey,
        density: preferences.density,
        revision: nextRevision,
      },
      { onConflict: "user_id" },
    )
    .select(
      "user_id, appearance_mode, active_custom_theme_id, builtin_theme_key, system_light_theme_key, system_dark_theme_key, interface_font_key, reading_font_key, code_font_key, density, revision, updated_at",
    )
    .single()

  if (updateError) {
    return NextResponse.json(
      { error: appError("UNKNOWN_ERROR") },
      { status: 500, headers: { "Cache-Control": "no-store" } },
    )
  }

  let activeConfig =
    (resolvedCustomId &&
      customThemes?.find(
        (t) =>
          t.id === resolvedCustomId || t.id === preferences.activeCustomThemeId,
      )) ||
    null

  if (!activeConfig && resolvedCustomId) {
    const { data: activeRow } = await supabase
      .from("user_themes")
      .select("configuration")
      .eq("id", resolvedCustomId)
      .eq("user_id", uid)
      .maybeSingle()
    const parsedConfig = themeSchema.safeParse(activeRow?.configuration)
    if (parsedConfig.success) activeConfig = parsedConfig.data
  }

  if (!activeConfig) {
    const fallbackKey =
      preferences.builtinThemeKey ??
      (preferences.appearanceMode === "light"
        ? preferences.systemLightThemeKey
        : preferences.systemDarkThemeKey)
    activeConfig = preset(fallbackKey) ?? preset("rabit-black")!
  }

  void recordThemeRevisionServer({
    supabase,
    userId: uid,
    themeId: resolvedCustomId,
    targetKey: resolvedCustomId
      ? `custom:${resolvedCustomId}`
      : `builtin:${activeConfig.baseTheme}`,
    parentRevision: currentRevision || null,
    configuration: activeConfig,
    changeSummary: `Saved appearance (${preferences.appearanceMode}, ${preferences.density})`,
    source: "manual_editor",
  })

  return NextResponse.json(
    { preferences: updatedPrefs },
    { headers: { "Cache-Control": "no-store" } },
  )
}
