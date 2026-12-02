"use client"

import {
  Button,
  Badge,
  Input,
  SelectField,
  DropdownMenu,
  IconButton,
  AlertDialog,
  toast,
} from "@rabit/ui"
import { Icon } from "@rabit/ui/icons"
import { useState } from "react"
import { brandCollection, builtInThemes, preset } from "@/lib/theme/presets"
import { themePalette, resolveTheme } from "@/lib/theme/resolver"
import { themeJson, type RabitTheme } from "@/lib/theme/schema"
import { downloadContent } from "@rabit/content"
import {
  useThemeStudio,
  toggleFavorite,
  removePersonalTheme,
} from "@/lib/theme/store"
import { findTheme } from "@/lib/theme/storage"
import { Palette } from "./palette"

export function exportTheme(theme: RabitTheme) {
  const {
    $schema,
    version,
    id,
    name,
    appearance,
    baseTheme,
    colors,
    fonts,
    syntaxPreset,
    syntax,
    diagrams,
    surfaces,
    backgrounds,
    mascot,
    particles,
    scrollbar,
    cursor,
    motion,
    layout,
  } = resolveTheme(theme)
  downloadContent(
    themeJson({
      $schema,
      version,
      id,
      name,
      appearance,
      baseTheme,
      colors,
      fonts,
      syntaxPreset,
      syntax,
      diagrams,
      surfaces,
      backgrounds,
      mascot,
      particles,
      scrollbar,
      cursor,
      motion,
      layout,
    }),
    id + ".json",
    "application/json",
  )
}

export function ThemeLibrary({
  active,
  onPreview,
  onApply,
  onEdit,
}: {
  active?: string
  onPreview: (theme: RabitTheme) => void
  onApply: (theme: RabitTheme) => void
  onEdit: (theme: RabitTheme, duplicate?: boolean) => void
}) {
  const library = useThemeStudio((state) => state.library)
  const [query, setQuery] = useState("")
  const [filter, setFilter] = useState("all")
  const [deleting, setDeleting] = useState<RabitTheme>()
  const keys = {
    all: "All themes",
    builtIn: "Built-in",
    brand: brandCollection,
    personal: "My themes",
    favorites: "Favorites",
    recent: "Recently used",
    imported: "Imported",
    access: "Accessibility",
  } as const
  const items =
    filter === "recent"
      ? library.recent
          .map((id) => findTheme(library, id))
          .filter((theme) => !!theme)
      : [...library.themes, ...builtInThemes]
  const shown = items.filter((theme) => {
    const builtIn = preset(theme.id)
    const allowed =
      filter === "all" ||
      filter === "recent" ||
      (filter === "builtIn" && !!builtIn) ||
      (filter === "brand" && builtIn?.collection === brandCollection) ||
      (filter === "personal" && !builtIn) ||
      (filter === "favorites" && library.favorites.includes(theme.id)) ||
      (filter === "imported" && library.imported.includes(theme.id)) ||
      (filter === "access" && builtIn?.collection === "Accessibility")
    return (
      allowed && theme.name.toLowerCase().includes(query.trim().toLowerCase())
    )
  })
  return (
    <div className="studio-library">
      <div className="studio-library-toolbar">
        <Input
          aria-label="Search themes"
          placeholder="Find a theme"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        <SelectField
          label="Filter themes"
          value={filter}
          valueLabel={keys[filter as keyof typeof keys]}
          options={Object.entries(keys).map(([value, label]) => ({
            value,
            label,
          }))}
          onValueChange={setFilter}
        />
      </div>
      {!shown.length && (
        <p className="studio-muted">No themes match this filter.</p>
      )}
      <div className="studio-library-grid">
        {shown.map((theme) => {
          const palette = themePalette(theme)
          const [bg, , fg, muted, accent] = palette
          const builtIn = preset(theme.id)
          const resolved = resolveTheme(theme)
          return (
            <article
              key={theme.id}
              className="studio-theme-card"
              data-active={theme.id === active || undefined}
            >
              <div
                className="studio-card-sample"
                style={{ background: bg, color: fg }}
              >
                <strong>Aa</strong>
                <code style={{ color: resolved.syntax?.keyword ?? accent }}>
                  <span>const</span> <span style={{ color: muted }}>rabit</span>{" "}
                  = true
                </code>
                <Palette colors={palette} />
              </div>
              <div className="studio-theme-card-body">
                <div className="studio-theme-card-heading">
                  <h3>{theme.name}</h3>
                  {theme.id === active && <Badge>Active</Badge>}
                  <small>
                    {builtIn?.collection ?? "Personal"} · {theme.appearance}
                  </small>
                </div>
                <div className="studio-theme-card-actions">
                  <Button
                    variant="ghost"
                    size="xs"
                    onClick={() => onPreview(theme)}
                  >
                    Preview
                  </Button>
                  <Button
                    variant="secondary"
                    size="xs"
                    onClick={() => onApply(theme)}
                  >
                    Apply
                  </Button>
                  <DropdownMenu
                    trigger={
                      <IconButton label={"More options for " + theme.name}>
                        <Icon name="more" size={16} />
                      </IconButton>
                    }
                    actions={[
                      ...(!builtIn
                        ? [
                            {
                              id: "edit",
                              label: "Edit",
                              onSelect: () => onEdit(theme),
                            },
                          ]
                        : []),
                      {
                        id: "duplicate",
                        label: "Duplicate",
                        onSelect: () => onEdit(theme, true),
                      },
                      {
                        id: "favorite",
                        label: library.favorites.includes(theme.id)
                          ? "Remove favorite"
                          : "Add favorite",
                        onSelect: () => toggleFavorite("favorites", theme.id),
                      },
                      {
                        id: "export",
                        label: "Export JSON",
                        onSelect: () => exportTheme(theme),
                      },
                      ...(!builtIn
                        ? [
                            {
                              id: "delete",
                              label: "Delete",
                              destructive: true,
                              onSelect: () => setDeleting(theme),
                            },
                          ]
                        : []),
                    ]}
                  />
                </div>
              </div>
            </article>
          )
        })}
      </div>
      {deleting && (
        <AlertDialog
          open
          onOpenChange={(open) => {
            if (!open) setDeleting(undefined)
          }}
          title={"Delete " + deleting.name + "?"}
          description="This removes the personal theme from your device."
          confirmLabel="Delete theme"
          destructive
          onConfirm={() => {
            removePersonalTheme(deleting.id)
            setDeleting(undefined)
            toast.success("Theme removed")
          }}
        />
      )}
    </div>
  )
}
