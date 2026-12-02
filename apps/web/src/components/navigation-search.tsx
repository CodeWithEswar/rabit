"use client"

import { Button, IconButton, Tooltip } from "@rabit/ui"
import { Icon } from "@rabit/ui/icons"
import { cn } from "@rabit/ui/lib/utils"
import { useRouter } from "next/navigation"
import {
  cloneElement,
  useEffect,
  useId,
  useSyncExternalStore,
  type ReactElement,
} from "react"
import { useOptionalCommandCenter } from "@/features/search/context"

export type NavigationSearchGroup = {
  label: string
  pages: {
    title: string
    href: string
    description?: string
  }[]
}

const subscribe = () => () => {}
const isApplePlatform = () =>
  typeof navigator !== "undefined" &&
  /Mac|iPhone|iPad|iPod/.test(navigator.platform)

export function NavigationSearch({
  groups,
  documentation = false,
  showLabel = false,
  responsiveCompact = true,
  label,
  trigger,
  className,
}: {
  groups: NavigationSearchGroup[]
  documentation?: boolean
  showLabel?: boolean
  responsiveCompact?: boolean
  label?: string
  trigger?: ReactElement<{
    onClick?: () => void
    "aria-label"?: string
    "aria-haspopup"?: "dialog" | "true"
  }>
  className?: string
}) {
  const router = useRouter()
  const commandCenter = useOptionalCommandCenter()
  const openCommandCenter = commandCenter?.openCommandCenter
  const registerSupplementalNavGroups =
    commandCenter?.registerSupplementalNavGroups
  const sourceId = useId()
  const isMac = useSyncExternalStore(subscribe, isApplePlatform, () => false)
  const shortcutText = isMac ? "⌘K" : "Ctrl K"
  const groupsSignature = groups
    .map(
      (g) =>
        `${g.label}:${g.pages.map((p) => `${p.href}:${p.title}`).join(",")}`,
    )
    .join("|")

  useEffect(() => {
    if (groups.length === 0 || !registerSupplementalNavGroups) return
    return registerSupplementalNavGroups(sourceId, groups)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [registerSupplementalNavGroups, sourceId, groupsSignature])

  const openSearch = () => {
    if (openCommandCenter) {
      openCommandCenter()
      return
    }
    router.push("/search")
  }

  if (trigger) {
    return cloneElement(trigger, {
      onClick: openSearch,
      "aria-haspopup": "dialog",
    })
  }

  const accessibleLabel =
    label ?? (documentation ? "Search documentation" : "Search components")
  const triggerText =
    label && label !== "Search anything" ? label : "Search…"

  if (documentation && showLabel) {
    return (
      <Tooltip
        label={accessibleLabel}
        description="Search docs, subjects, and commands"
        shortcutId="search"
        side="bottom"
      >
        <Button
          variant="secondary"
          className={cn("docs-search", className)}
          aria-label={accessibleLabel}
          aria-haspopup="dialog"
          leading={<Icon name="search" size={16} />}
          onClick={openSearch}
        >
          <span>{label ?? "Search docs…"}</span>
          <kbd className="ui-kbd" aria-hidden="true">
            {shortcutText}
          </kbd>
        </Button>
      </Tooltip>
    )
  }

  if (showLabel) {
    return (
      <Tooltip
        label={accessibleLabel}
        description="Search docs, themes, and commands"
        shortcutId="search"
        side="bottom"
      >
        <button
          type="button"
          onClick={openSearch}
          aria-haspopup="dialog"
          aria-label={accessibleLabel}
          className={cn(
            "rabit-cmd-trigger",
            responsiveCompact && "rabit-cmd-trigger-responsive",
            className,
          )}
        >
          <span className="rabit-cmd-trigger-label">
            <Icon name="search" size={16} />
            <span className="rabit-cmd-trigger-text">{triggerText}</span>
          </span>
          <kbd className="rabit-cmd-trigger-kbd" aria-hidden="true">
            {shortcutText}
          </kbd>
        </button>
      </Tooltip>
    )
  }

  return (
    <IconButton
      label={accessibleLabel}
      tooltip={{
        label: accessibleLabel,
        description: "Search docs, themes, and commands",
        shortcutId: "search",
        side: "bottom",
      }}
      variant="secondary"
      onClick={openSearch}
      aria-haspopup="dialog"
      className={className}
    >
      <Icon name="search" size={16} />
    </IconButton>
  )
}
