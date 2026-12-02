"use client"

import { Command } from "cmdk"
import {
  AlertDialog as RadixAlert,
  ContextMenu as Context,
  Dialog as RadixDialog,
  DropdownMenu as Dropdown,
  HoverCard as Hover,
  Popover as Pop,
} from "radix-ui"
import {
  isValidElement,
  useEffect,
  useRef,
  useState,
  type ComponentProps,
  type ReactElement,
  type ReactNode,
} from "react"
import { Icon } from "../icons/icon"
import { cn } from "../lib/utils"
import { BevelFrame } from "./layout"
import {
  Button,
  ButtonGroup,
  IconButton,
  resolveIconButtonTooltipConfig,
  type ButtonProps,
  type IconButtonProps,
} from "./primitives"
import {
  DisabledTooltip,
  OverlayTriggerTooltipContext,
  Tooltip,
  type TooltipConfig,
} from "./tooltip"

function useOverlayTooltipState(
  controlledOpen: boolean | undefined,
  defaultOpen: boolean | undefined,
  onOpenChange?: (open: boolean) => void,
) {
  const [internalOpen, setInternalOpen] = useState(Boolean(defaultOpen))
  const [suppressedAfterClose, setSuppressedAfterClose] = useState(false)
  const cooldownRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const isOpen = controlledOpen ?? internalOpen

  useEffect(() => {
    return () => {
      if (cooldownRef.current) clearTimeout(cooldownRef.current)
    }
  }, [])

  function handleOpenChange(nextOpen: boolean) {
    if (isOpen && !nextOpen) {
      setSuppressedAfterClose(true)
      if (cooldownRef.current) clearTimeout(cooldownRef.current)
      cooldownRef.current = setTimeout(() => {
        setSuppressedAfterClose(false)
      }, 250)
    } else if (nextOpen) {
      if (cooldownRef.current) clearTimeout(cooldownRef.current)
      setSuppressedAfterClose(false)
    }
    if (controlledOpen === undefined) {
      setInternalOpen(nextOpen)
    }
    onOpenChange?.(nextOpen)
  }

  return {
    isOpen,
    suppressTooltip: isOpen || suppressedAfterClose,
    handleOpenChange,
  }
}

function renderOverlayTrigger(
  triggerElement: ReactElement,
  sourceTrigger: ReactElement,
  suppressTooltip: boolean,
  tooltipOverride?: TooltipConfig,
) {
  const isIcon =
    isValidElement<IconButtonProps>(sourceTrigger) &&
    sourceTrigger.type === IconButton
  if (!isIcon && !tooltipOverride) {
    return triggerElement
  }

  const tooltipConfig = tooltipOverride
    ? tooltipOverride
    : isIcon
      ? resolveIconButtonTooltipConfig(
          sourceTrigger.props.label,
          sourceTrigger.props.tooltip,
        )
      : null

  const disabled = isIcon ? sourceTrigger.props.disabled : false
  const disabledReason = isIcon ? sourceTrigger.props.disabledReason : undefined

  if (disabled && disabledReason) {
    return (
      <OverlayTriggerTooltipContext.Provider value>
        <DisabledTooltip
          disabled
          reason={disabledReason}
          side={tooltipConfig?.side}
          align={tooltipConfig?.align}
        >
          {triggerElement}
        </DisabledTooltip>
      </OverlayTriggerTooltipContext.Provider>
    )
  }

  if (!tooltipConfig) {
    return (
      <OverlayTriggerTooltipContext.Provider value>
        {triggerElement}
      </OverlayTriggerTooltipContext.Provider>
    )
  }

  return (
    <OverlayTriggerTooltipContext.Provider value>
      <Tooltip
        label={tooltipConfig.label}
        description={tooltipConfig.description}
        shortcut={tooltipConfig.shortcut}
        shortcutId={tooltipConfig.shortcutId}
        side={tooltipConfig.side}
        align={tooltipConfig.align}
        sideOffset={tooltipConfig.sideOffset}
        collisionPadding={tooltipConfig.collisionPadding}
        arrow={tooltipConfig.arrow}
        disabled={suppressTooltip}
      >
        {triggerElement}
      </Tooltip>
    </OverlayTriggerTooltipContext.Provider>
  )
}

export interface DialogProps extends Omit<
  ComponentProps<typeof RadixDialog.Root>,
  "children"
> {
  title: ReactNode
  description?: ReactNode
  trigger?: ReactElement
  children: ReactNode
  className?: string
  responsiveSheet?: boolean
  dismissible?: boolean
  hideHeader?: boolean
  onOpenAutoFocus?: ComponentProps<
    typeof RadixDialog.Content
  >["onOpenAutoFocus"]
  onCloseAutoFocus?: ComponentProps<
    typeof RadixDialog.Content
  >["onCloseAutoFocus"]
}

function Modal({
  title,
  description,
  trigger,
  children,
  className,
  responsiveSheet,
  dismissible = true,
  hideHeader = false,
  onOpenAutoFocus,
  onCloseAutoFocus,
  position,
  open,
  onOpenChange,
  ...props
}: DialogProps & { position?: "drawer" | "right" | "left" }) {
  const { suppressTooltip, handleOpenChange } = useOverlayTooltipState(
    open,
    props.defaultOpen,
    onOpenChange,
  )
  return (
    <RadixDialog.Root {...props} open={open} onOpenChange={handleOpenChange}>
      {trigger &&
        renderOverlayTrigger(
          <RadixDialog.Trigger asChild>{trigger}</RadixDialog.Trigger>,
          trigger,
          suppressTooltip,
        )}
      <RadixDialog.Portal>
        <RadixDialog.Overlay className="ui-overlay" />
        <RadixDialog.Content
          asChild
          {...(!description ? { "aria-describedby": undefined } : {})}
          onOpenAutoFocus={onOpenAutoFocus}
          onCloseAutoFocus={onCloseAutoFocus}
          onEscapeKeyDown={
            dismissible ? undefined : (event) => event.preventDefault()
          }
          onPointerDownOutside={
            dismissible ? undefined : (event) => event.preventDefault()
          }
          onInteractOutside={
            dismissible ? undefined : (event) => event.preventDefault()
          }
        >
          <BevelFrame
            className={cn("ui-dialog", className)}
            depth="strong"
            data-position={position}
            data-dismissible={dismissible ? undefined : "false"}
            data-responsive-sheet={responsiveSheet || undefined}
          >
            {hideHeader ? (
              <>
                <RadixDialog.Title className="ui-sr-only">
                  {title}
                </RadixDialog.Title>
                {description && (
                  <RadixDialog.Description className="ui-sr-only">
                    {description}
                  </RadixDialog.Description>
                )}
                {dismissible && (
                  <div className="ui-dialog-floating-close">
                    <RadixDialog.Close asChild>
                      <IconButton label="Close dialog" tooltip={false}>
                        <Icon name="close" size={18} />
                      </IconButton>
                    </RadixDialog.Close>
                  </div>
                )}
              </>
            ) : (
              <header className="ui-dialog-header">
                <div>
                  <RadixDialog.Title className="ui-dialog-title">
                    {title}
                  </RadixDialog.Title>
                  {description && (
                    <RadixDialog.Description className="ui-dialog-description">
                      {description}
                    </RadixDialog.Description>
                  )}
                </div>
                {dismissible && (
                  <RadixDialog.Close asChild>
                    <IconButton label="Close dialog" tooltip={false}>
                      <Icon name="close" size={18} />
                    </IconButton>
                  </RadixDialog.Close>
                )}
              </header>
            )}
            <div className="ui-dialog-body">{children}</div>
          </BevelFrame>
        </RadixDialog.Content>
      </RadixDialog.Portal>
    </RadixDialog.Root>
  )
}

export function Dialog(props: DialogProps) {
  return <Modal {...props} />
}
export function Drawer(props: DialogProps) {
  return <Modal {...props} position="drawer" />
}
export function Sheet({
  side = "right",
  ...props
}: DialogProps & { side?: "left" | "right" | "bottom" }) {
  return <Modal {...props} position={side === "bottom" ? "drawer" : side} />
}
export const DialogClose = RadixDialog.Close

export interface AlertDialogProps extends ComponentProps<
  typeof RadixAlert.Root
> {
  trigger?: ReactElement
  title: string
  description: string
  confirmLabel?: string
  confirmDisabled?: boolean
  cancelLabel?: string
  destructive?: boolean
  onConfirm: () => void
}

export function AlertDialog({
  trigger,
  title,
  description,
  confirmLabel = "Continue",
  confirmDisabled,
  cancelLabel = "Cancel",
  destructive,
  onConfirm,
  children,
  open,
  onOpenChange,
  ...props
}: AlertDialogProps) {
  const { suppressTooltip, handleOpenChange } = useOverlayTooltipState(
    open,
    props.defaultOpen,
    onOpenChange,
  )
  return (
    <RadixAlert.Root {...props} open={open} onOpenChange={handleOpenChange}>
      {trigger &&
        renderOverlayTrigger(
          <RadixAlert.Trigger asChild>{trigger}</RadixAlert.Trigger>,
          trigger,
          suppressTooltip,
        )}
      <RadixAlert.Portal>
        <RadixAlert.Overlay className="ui-overlay" />
        <RadixAlert.Content asChild>
          <BevelFrame className="ui-dialog ui-alert-dialog" depth="strong">
            <div
              className="ui-alert-dialog-mark"
              data-destructive={destructive || undefined}
            >
              <Icon name="alert" size={20} />
            </div>
            <RadixAlert.Title className="ui-dialog-title">
              {title}
            </RadixAlert.Title>
            <RadixAlert.Description className="ui-dialog-description">
              {description}
            </RadixAlert.Description>
            {children}
            <footer className="ui-dialog-footer">
              <RadixAlert.Cancel asChild>
                <Button variant="outline">{cancelLabel}</Button>
              </RadixAlert.Cancel>
              <RadixAlert.Action asChild>
                <Button
                  variant={destructive ? "destructive" : "primary"}
                  disabled={confirmDisabled}
                  onClick={onConfirm}
                >
                  {confirmLabel}
                </Button>
              </RadixAlert.Action>
            </footer>
          </BevelFrame>
        </RadixAlert.Content>
      </RadixAlert.Portal>
    </RadixAlert.Root>
  )
}

export function Popover({
  trigger,
  children,
  align = "start",
  className,
  open,
  onOpenChange,
  ...props
}: ComponentProps<typeof Pop.Root> & {
  trigger: ReactElement
  align?: "start" | "center" | "end"
  className?: string
}) {
  const { suppressTooltip, handleOpenChange } = useOverlayTooltipState(
    open,
    props.defaultOpen,
    onOpenChange,
  )
  return (
    <Pop.Root {...props} open={open} onOpenChange={handleOpenChange}>
      {renderOverlayTrigger(
        <Pop.Trigger asChild>{trigger}</Pop.Trigger>,
        trigger,
        suppressTooltip,
      )}
      <Pop.Portal>
        <Pop.Content
          align={align}
          sideOffset={8}
          collisionPadding={12}
          className={cn("ui-floating ui-popover", className)}
        >
          {children}
        </Pop.Content>
      </Pop.Portal>
    </Pop.Root>
  )
}

export interface MenuAction {
  id: string
  label: string
  disabled?: boolean
  destructive?: boolean
  shortcut?: string
  icon?: ReactNode
  checked?: boolean
  onSelect: () => void
}

function MenuLabel({ action }: { action: MenuAction }) {
  return (
    <>
      {action.icon}
      <span>{action.label}</span>
      {action.checked && (
        <span className="ui-item-check" aria-hidden="true">
          <Icon name="check" size={16} />
        </span>
      )}
      {action.shortcut && (
        <kbd className="ui-menu-shortcut">{action.shortcut}</kbd>
      )}
    </>
  )
}

export const DropdownMenuTrigger = Dropdown.Trigger

export function DropdownMenuContent({
  className,
  sideOffset = 6,
  collisionPadding = 12,
  align = "end",
  ...props
}: ComponentProps<typeof Dropdown.Content>) {
  return (
    <Dropdown.Portal>
      <Dropdown.Content
        {...props}
        align={align}
        sideOffset={sideOffset}
        collisionPadding={collisionPadding}
        className={cn("ui-floating ui-menu", className)}
      />
    </Dropdown.Portal>
  )
}

export function DropdownMenuLabel({
  className,
  ...props
}: ComponentProps<typeof Dropdown.Label>) {
  return (
    <Dropdown.Label {...props} className={cn("ui-menu-label", className)} />
  )
}

export function DropdownMenuSeparator({
  className,
  ...props
}: ComponentProps<typeof Dropdown.Separator>) {
  return (
    <Dropdown.Separator
      {...props}
      className={cn("ui-menu-separator", className)}
    />
  )
}

export function DropdownMenuItem({
  className,
  destructive,
  ...props
}: ComponentProps<typeof Dropdown.Item> & { destructive?: boolean }) {
  return (
    <Dropdown.Item
      {...props}
      data-danger={destructive || undefined}
      className={cn("ui-menu-item", className)}
    />
  )
}

export function DropdownMenuCheckboxItem({
  className,
  children,
  description,
  ...props
}: ComponentProps<typeof Dropdown.CheckboxItem> & { description?: ReactNode }) {
  return (
    <Dropdown.CheckboxItem
      {...props}
      className={cn("ui-menu-item ui-menu-checkbox-item", className)}
    >
      <span className="ui-menu-checkbox-box" aria-hidden="true">
        <Dropdown.ItemIndicator className="ui-menu-checkbox-indicator">
          <Icon name="check" size={12} />
        </Dropdown.ItemIndicator>
      </span>
      <span className="ui-menu-checkbox-copy">
        <span className="ui-menu-checkbox-label">{children}</span>
        {description && <small>{description}</small>}
      </span>
    </Dropdown.CheckboxItem>
  )
}

export type DropdownMenuProps = ComponentProps<typeof Dropdown.Root> &
  (
    | {
        trigger: ReactElement
        header?: ReactNode
        actions: readonly MenuAction[]
        align?: "start" | "end" | "center"
        menuClassName?: string
        tooltip?: TooltipConfig
        children?: never
      }
    | {
        children: ReactNode
        trigger?: never
        header?: never
        actions?: never
        align?: never
        menuClassName?: never
        tooltip?: never
      }
  )

export function DropdownMenu({
  trigger,
  header,
  actions,
  align = "start",
  menuClassName,
  tooltip,
  open,
  onOpenChange,
  children,
  ...props
}: DropdownMenuProps) {
  const { suppressTooltip, handleOpenChange } = useOverlayTooltipState(
    open,
    props.defaultOpen,
    onOpenChange,
  )
  if (!actions) {
    return (
      <Dropdown.Root {...props} open={open} onOpenChange={handleOpenChange}>
        {children}
      </Dropdown.Root>
    )
  }
  return (
    <Dropdown.Root {...props} open={open} onOpenChange={handleOpenChange}>
      {renderOverlayTrigger(
        <Dropdown.Trigger asChild>{trigger}</Dropdown.Trigger>,
        trigger,
        suppressTooltip,
        tooltip,
      )}
      <Dropdown.Portal>
        <Dropdown.Content
          align={align}
          sideOffset={6}
          collisionPadding={12}
          className={cn("ui-floating ui-menu", menuClassName)}
        >
          {header && (
            <>
              <div className="ui-menu-header">{header}</div>
              <Dropdown.Separator className="ui-menu-separator" />
            </>
          )}
          {actions.map((action) => (
            <Dropdown.Item
              key={action.id}
              disabled={action.disabled}
              onSelect={action.onSelect}
              aria-current={action.checked || undefined}
              data-danger={action.destructive || undefined}
              className="ui-menu-item"
            >
              <MenuLabel action={action} />
            </Dropdown.Item>
          ))}
        </Dropdown.Content>
      </Dropdown.Portal>
    </Dropdown.Root>
  )
}

export function ContextMenu({
  children,
  actions,
}: {
  children: ReactElement
  actions: readonly MenuAction[]
}) {
  return (
    <Context.Root>
      <Context.Trigger asChild>{children}</Context.Trigger>
      <Context.Portal>
        <Context.Content collisionPadding={12} className="ui-floating ui-menu">
          {actions.map((action) => (
            <Context.Item
              key={action.id}
              disabled={action.disabled}
              onSelect={action.onSelect}
              data-danger={action.destructive || undefined}
              className="ui-menu-item"
            >
              <MenuLabel action={action} />
            </Context.Item>
          ))}
        </Context.Content>
      </Context.Portal>
    </Context.Root>
  )
}

export function HoverCard({
  trigger,
  children,
  openDelay = 350,
}: {
  trigger: ReactElement
  children: ReactNode
  openDelay?: number
}) {
  return (
    <Hover.Root openDelay={openDelay} closeDelay={150}>
      <Hover.Trigger asChild>{trigger}</Hover.Trigger>
      <Hover.Portal>
        <Hover.Content
          className="ui-floating ui-popover"
          align="start"
          sideOffset={8}
          collisionPadding={12}
        >
          {children}
        </Hover.Content>
      </Hover.Portal>
    </Hover.Root>
  )
}

export function CommandDialog({
  title,
  placeholder = "Type a command…",
  children,
  ...props
}: Omit<DialogProps, "children"> & {
  placeholder?: string
  children: ReactNode
}) {
  return (
    <Dialog
      {...props}
      title={title}
      className={cn("ui-command-dialog", props.className)}
    >
      <Command label={typeof title === "string" ? title : "Commands"}>
        <div className="ui-command-field">
          <Icon name="search" size={18} />
          <Command.Input
            autoFocus
            className="ui-command-input"
            placeholder={placeholder}
          />
        </div>
        <Command.List
          className="ui-command-list"
          data-native-scrollbar="compact"
        >
          <Command.Empty className="ui-command-empty">
            No results found.
          </Command.Empty>
          {children}
        </Command.List>
        <footer className="ui-command-footer">
          <span>
            <kbd>↑</kbd> <kbd>↓</kbd> Navigate
          </span>
          <span>
            <kbd>Enter</kbd> Select
          </span>
          <span>
            <kbd>Esc</kbd> Close
          </span>
        </footer>
      </Command>
    </Dialog>
  )
}

export function CommandItem({
  className,
  ...props
}: ComponentProps<typeof Command.Item>) {
  return <Command.Item {...props} className={cn("ui-menu-item", className)} />
}
export const CommandGroup = Command.Group

export function SplitButton({
  children,
  actions,
  menuLabel = "More actions",
  ...props
}: ButtonProps & { actions: readonly MenuAction[]; menuLabel?: string }) {
  return (
    <ButtonGroup>
      <Button {...props}>{children}</Button>
      <DropdownMenu
        align="end"
        actions={actions}
        trigger={
          <IconButton
            label={menuLabel}
            disabled={props.disabled || props.loading}
            variant={props.variant ?? "primary"}
          >
            <Icon name="chevron" size={16} />
          </IconButton>
        }
      />
    </ButtonGroup>
  )
}
