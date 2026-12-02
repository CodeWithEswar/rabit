"use client"

import {
  Button,
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  IconButton,
  Sheet,
  Stack,
  Switch,
} from "@rabit/ui"
import { Icon } from "@rabit/ui/icons"
import { useState } from "react"
import { create } from "zustand"
import { persist } from "zustand/middleware"
import { useMediaQueryMatch } from "../hooks/use-client-media-storage"

export type AptitudeViewOptionId =
  | "showRuler"
  | "showVelocityArrows"
  | "showEntityLabels"
  | "showElapsedTime"
  | "showRelativeSpeed"
  | "showMotionTrails"
  | "showEventMarkers"
  | "showEquations"
  | "showGrid"
  | "autoFit"

export interface AptitudeViewOptionMeta {
  id: AptitudeViewOptionId
  label: string
  description: string
  defaultValue: boolean
}

export const APTITUDE_VIEW_OPTIONS: readonly AptitudeViewOptionMeta[] = [
  {
    id: "showRuler",
    label: "Show distance ruler",
    description: "Display calibrated distance scale markings",
    defaultValue: true,
  },
  {
    id: "showVelocityArrows",
    label: "Show velocity arrows",
    description: "Display signed speed direction vectors",
    defaultValue: true,
  },
  {
    id: "showEntityLabels",
    label: "Show entity labels",
    description: "Label moving vehicles, trains, boats, and runners",
    defaultValue: true,
  },
  {
    id: "showElapsedTime",
    label: "Show elapsed time",
    description: "Show synchronized live simulation clock",
    defaultValue: true,
  },
  {
    id: "showRelativeSpeed",
    label: "Show relative speed",
    description: "Display combined relative closing or separation speed",
    defaultValue: true,
  },
  {
    id: "showMotionTrails",
    label: "Show motion trails",
    description: "Trace path traversed from origin to current position",
    defaultValue: true,
  },
  {
    id: "showEventMarkers",
    label: "Show event markers",
    description: "Mark meetings, clearance points, and stops",
    defaultValue: true,
  },
  {
    id: "showEquations",
    label: "Show equations",
    description: "Display substituted KaTeX mathematical equations",
    defaultValue: true,
  },
  {
    id: "showGrid",
    label: "Show grid",
    description: "Display subtle coordinate dot grid in canvas",
    defaultValue: true,
  },
  {
    id: "autoFit",
    label: "Auto-fit visualization",
    description: "Scale diagram proportionally to available width",
    defaultValue: true,
  },
] as const

type OptionMap = Record<AptitudeViewOptionId, boolean>

const DEFAULT_OPTIONS: OptionMap = {
  showRuler: true,
  showVelocityArrows: true,
  showEntityLabels: true,
  showElapsedTime: true,
  showRelativeSpeed: true,
  showMotionTrails: true,
  showEventMarkers: true,
  showEquations: true,
  showGrid: true,
  autoFit: true,
}

interface AptitudeViewStore {
  options: OptionMap
  setOption: (id: AptitudeViewOptionId, value: boolean) => void
  resetOptions: () => void
}

export const useAptitudeViewStore = create<AptitudeViewStore>()(
  persist(
    (set) => ({
      options: { ...DEFAULT_OPTIONS },
      setOption: (id, value) =>
        set((state) => ({
          options: { ...state.options, [id]: value },
        })),
      resetOptions: () => set({ options: { ...DEFAULT_OPTIONS } }),
    }),
    {
      name: "rabit.aptitude.view-options.v1",
      partialize: (s) => ({ options: s.options }),
    },
  ),
)

export function AptitudeViewOptions({
  supportedIds,
  compact,
}: {
  supportedIds?: readonly AptitudeViewOptionId[]
  compact?: boolean
}) {
  const options = useAptitudeViewStore((s) => s.options)
  const setOption = useAptitudeViewStore((s) => s.setOption)
  const resetOptions = useAptitudeViewStore((s) => s.resetOptions)

  const isMobile = useMediaQueryMatch("(max-width: 639px)")
  const [sheetOpen, setSheetOpen] = useState(false)

  const visibleDefs = supportedIds
    ? APTITUDE_VIEW_OPTIONS.filter((opt) => supportedIds.includes(opt.id))
    : APTITUDE_VIEW_OPTIONS

  const useIcon = Boolean(compact ?? isMobile)

  // Mobile uses existing Sheet primitive cleanly; desktop uses DropdownMenu
  if (isMobile) {
    return (
      <>
        <IconButton
          label="View options"
          variant="secondary"
          tooltip={{ label: "View options", side: "bottom" }}
          onClick={() => setSheetOpen(true)}
        >
          <Icon name="settings" size={16} />
        </IconButton>
        <Sheet
          open={sheetOpen}
          onOpenChange={setSheetOpen}
          side="bottom"
          title="Visualization options"
          description="Customize mathematical overlays without resetting simulation time."
        >
          <Stack gap={12}>
            {visibleDefs.map((def) => (
              <div
                key={def.id}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: "0.75rem",
                  minHeight: "44px",
                }}
              >
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: "0.875rem", fontWeight: 500 }}>
                    {def.label}
                  </div>
                  <div
                    style={{
                      fontSize: "0.75rem",
                      color: "var(--text-secondary)",
                    }}
                  >
                    {def.description}
                  </div>
                </div>
                <Switch
                  aria-label={def.label}
                  checked={options[def.id]}
                  onCheckedChange={(checked) => setOption(def.id, checked)}
                />
              </div>
            ))}
            <Button variant="secondary" size="sm" onClick={resetOptions}>
              Reset to defaults
            </Button>
          </Stack>
        </Sheet>
      </>
    )
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        {useIcon ? (
          <IconButton label="View options" variant="secondary">
            <Icon name="settings" size={16} />
          </IconButton>
        ) : (
          <Button
            type="button"
            variant="secondary"
            size="sm"
            aria-label="View options"
          >
            <Icon name="settings" size={16} />
            <span>View</span>
            <Icon name="chevron" size={12} />
          </Button>
        )}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-72">
        <DropdownMenuLabel>Visualization preferences</DropdownMenuLabel>
        <DropdownMenuSeparator />
        {visibleDefs.map((def) => (
          <DropdownMenuCheckboxItem
            key={def.id}
            checked={options[def.id]}
            onCheckedChange={(checked) => setOption(def.id, Boolean(checked))}
            onSelect={(e) => e.preventDefault()}
            description={def.description}
          >
            {def.label}
          </DropdownMenuCheckboxItem>
        ))}
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={resetOptions}>
          Reset preferences
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
