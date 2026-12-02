"use client"

import { Popover as RadixPopover, Tooltip as RadixTooltip } from "radix-ui"
import {
  createContext,
  useContext,
  useRef,
  useState,
  type ComponentProps,
  type ReactElement,
  type ReactNode,
} from "react"
import { Icon } from "../icons/icon"
import { useShortcutDisplay, type RegisteredShortcutId } from "../lib/shortcuts"
import { cn } from "../lib/utils"

const HasTooltipProviderContext = createContext(false)

/**
 * Prevents inner IconButton tooltips from nesting over outer Radix triggers
 * (e.g. DropdownMenu, Popover, Dialog) so data-state attributes stay clean.
 */
export const OverlayTriggerTooltipContext = createContext(false)

export interface TooltipConfig {
  label?: ReactNode
  content?: ReactNode
  description?: ReactNode
  shortcut?: string
  shortcutId?: RegisteredShortcutId
  side?: "top" | "right" | "bottom" | "left"
  align?: "start" | "center" | "end"
  sideOffset?: number
  collisionPadding?: number
  arrow?: boolean
}

export type TooltipProp = boolean | string | TooltipConfig

export function TooltipProvider({
  children,
  delayDuration = 350,
  skipDelayDuration = 300,
  disableHoverableContent = false,
}: {
  children: ReactNode
  delayDuration?: number
  skipDelayDuration?: number
  disableHoverableContent?: boolean
}) {
  return (
    <HasTooltipProviderContext.Provider value>
      <RadixTooltip.Provider
        delayDuration={delayDuration}
        skipDelayDuration={skipDelayDuration}
        disableHoverableContent={disableHoverableContent}
      >
        {children}
      </RadixTooltip.Provider>
    </HasTooltipProviderContext.Provider>
  )
}

export const TooltipTrigger = RadixTooltip.Trigger

export function TooltipBody({
  label,
  description,
  shortcut,
  shortcutId,
}: {
  label: ReactNode
  description?: ReactNode
  shortcut?: string
  shortcutId?: RegisteredShortcutId
}) {
  const shortcutText = useShortcutDisplay(shortcut, shortcutId)
  return (
    <div className="ui-tooltip-body">
      <div className="ui-tooltip-header">
        <span className="ui-tooltip-title">{label}</span>
        {shortcutText && (
          <kbd className="ui-kbd ui-tooltip-shortcut" aria-hidden="true">
            {shortcutText}
          </kbd>
        )}
      </div>
      {description && <p className="ui-tooltip-description">{description}</p>}
    </div>
  )
}

export function TooltipContent({
  className,
  side = "top",
  align = "center",
  sideOffset = 7,
  collisionPadding = 10,
  arrow = true,
  children,
  ...props
}: ComponentProps<typeof RadixTooltip.Content> & {
  arrow?: boolean
}) {
  return (
    <RadixTooltip.Portal>
      <RadixTooltip.Content
        {...props}
        side={side}
        align={align}
        sideOffset={sideOffset}
        collisionPadding={collisionPadding}
        className={cn("ui-tooltip", className)}
      >
        {children}
        {arrow && (
          <RadixTooltip.Arrow
            className="ui-tooltip-arrow"
            width={10}
            height={5}
          />
        )}
      </RadixTooltip.Content>
    </RadixTooltip.Portal>
  )
}

export function Tooltip({
  children,
  content,
  label,
  description,
  shortcut,
  shortcutId,
  side = "top",
  align = "center",
  sideOffset = 7,
  collisionPadding = 10,
  arrow = true,
  disabled = false,
  open,
  defaultOpen,
  onOpenChange,
  delayDuration,
}: {
  children: ReactNode
  content?: ReactNode
  label?: ReactNode
  description?: ReactNode
  shortcut?: string
  shortcutId?: RegisteredShortcutId
  side?: "top" | "right" | "bottom" | "left"
  align?: "start" | "center" | "end"
  sideOffset?: number
  collisionPadding?: number
  arrow?: boolean
  disabled?: boolean
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
  delayDuration?: number
}) {
  const hasProvider = useContext(HasTooltipProviderContext)
  const [internalOpen, setInternalOpen] = useState(Boolean(defaultOpen))
  const resolvedLabel = label ?? content
  const isConciseMode =
    resolvedLabel !== undefined &&
    resolvedLabel !== null &&
    resolvedLabel !== ""

  const effectiveOpen = disabled ? false : (open ?? internalOpen)

  const root = isConciseMode ? (
    <RadixTooltip.Root
      open={effectiveOpen}
      onOpenChange={(nextOpen) => {
        if (disabled) return
        if (open === undefined) setInternalOpen(nextOpen)
        onOpenChange?.(nextOpen)
      }}
      delayDuration={delayDuration}
    >
      <RadixTooltip.Trigger asChild>
        {children as ReactElement}
      </RadixTooltip.Trigger>
      {!disabled && (
        <TooltipContent
          side={side}
          align={align}
          sideOffset={sideOffset}
          collisionPadding={collisionPadding}
          arrow={arrow}
        >
          <TooltipBody
            label={resolvedLabel}
            description={description}
            shortcut={shortcut}
            shortcutId={shortcutId}
          />
        </TooltipContent>
      )}
    </RadixTooltip.Root>
  ) : (
    <RadixTooltip.Root
      open={open}
      defaultOpen={defaultOpen}
      onOpenChange={onOpenChange}
      delayDuration={delayDuration}
    >
      {children}
    </RadixTooltip.Root>
  )

  return hasProvider ? (
    root
  ) : (
    <TooltipProvider delayDuration={delayDuration ?? 350}>
      {root}
    </TooltipProvider>
  )
}

export function DisabledTooltip({
  disabled,
  reason,
  side = "top",
  align = "center",
  className,
  children,
}: {
  disabled?: boolean
  reason?: ReactNode
  side?: "top" | "right" | "bottom" | "left"
  align?: "start" | "center" | "end"
  className?: string
  children: ReactNode
}) {
  const hasProvider = useContext(HasTooltipProviderContext)
  const [open, setOpen] = useState(false)
  const active = Boolean(disabled && reason)

  const root = (
    <RadixTooltip.Root
      open={active ? open : false}
      onOpenChange={(nextOpen) => {
        if (active) setOpen(nextOpen)
      }}
    >
      <RadixTooltip.Trigger asChild>
        <span
          tabIndex={active ? 0 : undefined}
          className={cn("ui-tooltip-disabled-wrap", className)}
        >
          {children}
        </span>
      </RadixTooltip.Trigger>
      {active && (
        <TooltipContent side={side} align={align}>
          <TooltipBody label={reason} />
        </TooltipContent>
      )}
    </RadixTooltip.Root>
  )

  return hasProvider ? root : <TooltipProvider>{root}</TooltipProvider>
}

export function TruncatedTooltip({
  text,
  side = "top",
  align = "center",
  className,
}: {
  text: string
  side?: "top" | "right" | "bottom" | "left"
  align?: "start" | "center" | "end"
  className?: string
}) {
  const ref = useRef<HTMLSpanElement>(null)
  const [truncated, setTruncated] = useState(false)

  function measureOverflow() {
    const node = ref.current
    if (!node) return
    setTruncated(node.scrollWidth > node.clientWidth + 1)
  }

  return (
    <Tooltip content={text} side={side} align={align} disabled={!truncated}>
      <span
        ref={ref}
        className={cn("ui-truncated-text", className)}
        onMouseEnter={measureOverflow}
        onFocus={measureOverflow}
      >
        {text}
      </span>
    </Tooltip>
  )
}

export function HelpTooltip({
  title,
  description,
  children,
  label,
  side = "top",
  align = "center",
  className,
}: {
  title: ReactNode
  description: ReactNode
  children?: ReactNode
  label?: string
  side?: "top" | "right" | "bottom" | "left"
  align?: "start" | "center" | "end"
  className?: string
}) {
  const [open, setOpen] = useState(false)
  const accessibleLabel =
    label ??
    (typeof title === "string" ? `Help for ${title}` : "Contextual help")

  return (
    <RadixPopover.Root open={open} onOpenChange={setOpen}>
      <Tooltip
        label={title}
        description={description}
        side={side}
        align={align}
        disabled={open}
      >
        <RadixPopover.Trigger asChild>
          <button
            type="button"
            className={cn("ui-help-trigger", className)}
            aria-label={accessibleLabel}
          >
            <Icon name="help" size={16} />
          </button>
        </RadixPopover.Trigger>
      </Tooltip>
      <RadixPopover.Portal>
        <RadixPopover.Content
          side={side}
          align={align}
          sideOffset={8}
          collisionPadding={12}
          className="ui-floating ui-popover ui-help-popover"
        >
          <div className="ui-help-popover-head">
            <strong className="ui-help-popover-title">{title}</strong>
            <RadixPopover.Close asChild>
              <button
                type="button"
                className="ui-help-popover-close"
                aria-label="Close help"
              >
                <Icon name="close" size={12} />
              </button>
            </RadixPopover.Close>
          </div>
          <p className="ui-help-popover-desc">{description}</p>
          {children && <div className="ui-help-popover-body">{children}</div>}
        </RadixPopover.Content>
      </RadixPopover.Portal>
    </RadixPopover.Root>
  )
}
