"use client"

import { DropdownMenu, IconButton } from "@rabit/ui"
import { Icon } from "@rabit/ui/icons"
import { useRouter } from "next/navigation"
import { appearanceOptions, defaultAppearance } from "@/config/theme"
import { useAppearance } from "@/hooks/use-appearance"
import { findTheme, selectedTheme } from "@/lib/theme/storage"
import { selectLibraryTheme, useThemeStudio } from "@/lib/theme/store"

export function AppearanceSwitch({ label = "Appearance" }: { label?: string }) {
  const { preference, resolved, setPreference } = useAppearance()
  const router = useRouter()
  const library = useThemeStudio((state) => state.library)
  const draftName = useThemeStudio((state) => state.draft?.name)
  const draftTone = useThemeStudio((state) => state.draft?.appearance)
  const selected = preference ?? defaultAppearance
  const current = appearanceOptions.find((option) => option.value === selected)!
  const active = selectedTheme(
    library,
    preference,
    resolved === "light" ? "light" : "dark",
  )
  const favorites = library.favorites
    .map((id) => findTheme(library, id))
    .filter((theme) => !!theme)
  const quickThemes =
    active &&
    !favorites.some((theme) => theme.id === active.id) &&
    library.active === active.id
      ? [active, ...favorites]
      : favorites

  return (
    <div className="appearance-switch">
      <DropdownMenu
        align="end"
        modal={false}
        trigger={
          <IconButton
            label={label}
            variant="secondary"
            tooltip={{
              label,
              description: `Current: ${draftName ?? active?.name ?? current.label}`,
              side: "bottom",
            }}
          >
            <Icon
              name={
                draftTone
                  ? draftTone === "light"
                    ? "sun"
                    : "moon"
                  : current.icon
              }
              size={16}
            />
          </IconButton>
        }
        actions={[
          ...appearanceOptions.map(({ value, label, icon }) => ({
            id: value,
            label,
            icon: <Icon name={icon} size={16} />,
            checked: selected === value && (value === "system" || !active),
            onSelect: () => {
              useThemeStudio.getState().preview(null)
              if (value !== "system") selectLibraryTheme(null)
              setPreference(value)
            },
          })),
          ...quickThemes.map((theme) => ({
            id: theme.id,
            label: theme.name,
            icon: (
              <Icon
                name={theme.appearance === "dark" ? "moon" : "sun"}
                size={16}
              />
            ),
            checked: active?.id === theme.id && selected !== "system",
            onSelect: () => {
              useThemeStudio.getState().preview(null)
              selectLibraryTheme(theme.id)
              setPreference(theme.appearance)
            },
          })),
          {
            id: "theme-studio",
            label: "Open Theme Studio",
            icon: <Icon name="settings" size={16} />,
            onSelect: () => router.push("/settings/appearance"),
          },
        ]}
      />
    </div>
  )
}
