import { cva, type VariantProps } from "class-variance-authority"
import { Slot } from "radix-ui"
import { useContext, type ComponentProps, type ReactNode } from "react"
import { Icon } from "../icons/icon"
import { cn } from "../lib/utils"
import { Loader } from "./feedback"
import {
  DisabledTooltip,
  OverlayTriggerTooltipContext,
  Tooltip,
  type TooltipConfig,
  type TooltipProp,
} from "./tooltip"

export const buttonVariants = cva("ui-button", {
  variants: {
    variant: {
      primary: "ui-primary",
      secondary: "ui-secondary",
      outline: "ui-outline",
      ghost: "ui-ghost",
      destructive: "ui-destructive",
      link: "ui-link",
    },
    size: {
      xs: "ui-xs",
      sm: "ui-sm",
      md: "ui-md",
      lg: "ui-lg",
      xl: "ui-xl",
      icon: "ui-icon-button",
    },
    fullWidth: { true: "ui-full", false: "" },
  },
  defaultVariants: { variant: "primary", size: "md" },
})

export type ButtonProps = ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean
    leading?: ReactNode
    trailing?: ReactNode
    loading?: boolean
    loadingText?: ReactNode
  }

export function Button({
  asChild,
  variant,
  size,
  fullWidth,
  leading,
  trailing,
  loading,
  loadingText,
  disabled,
  children,
  className,
  type = "button",
  ...props
}: ButtonProps) {
  const classes = cn(buttonVariants({ variant, size, fullWidth }), className)
  if (asChild) {
    return (
      <Slot.Root
        {...props}
        className={classes}
        aria-disabled={disabled || loading || undefined}
        aria-busy={loading || undefined}
        tabIndex={disabled || loading ? -1 : props.tabIndex}
      >
        {children}
      </Slot.Root>
    )
  }
  return (
    <button
      {...props}
      type={type}
      className={classes}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
    >
      {loading && !loadingText && (
        <span className="ui-button-loader" aria-hidden="true">
          <Loader size="sm" />
        </span>
      )}
      {loading && loadingText ? (
        <span className="ui-button-label">
          <Loader size="xs" />
          <span>{loadingText}</span>
        </span>
      ) : (
        <span className="ui-button-label" data-loading={loading || undefined}>
          {leading}
          {children}
          {trailing}
        </span>
      )}
    </button>
  )
}

export interface IconButtonProps extends Omit<
  ButtonProps,
  "size" | "asChild" | "aria-label"
> {
  label: string
  tooltip?: TooltipProp
  disabledReason?: ReactNode
}

export function resolveIconButtonTooltipConfig(
  label: string,
  tooltip?: TooltipProp,
): TooltipConfig | null {
  if (tooltip === false) return null
  if (typeof tooltip === "string") {
    return { label: tooltip }
  }
  if (tooltip && typeof tooltip === "object") {
    return {
      label: tooltip.label ?? tooltip.content ?? label,
      description: tooltip.description,
      shortcut: tooltip.shortcut,
      shortcutId: tooltip.shortcutId,
      side: tooltip.side,
      align: tooltip.align,
      sideOffset: tooltip.sideOffset,
      collisionPadding: tooltip.collisionPadding,
      arrow: tooltip.arrow,
    }
  }
  return { label }
}

export function IconButton({
  label,
  tooltip,
  disabledReason,
  children,
  title,
  ...props
}: IconButtonProps) {
  const insideOverlayTrigger = useContext(OverlayTriggerTooltipContext)
  const tooltipConfig = resolveIconButtonTooltipConfig(label, tooltip)
  const button = (
    <Button
      variant="ghost"
      size="icon"
      aria-label={label}
      title={tooltip === false ? title : undefined}
      {...props}
    >
      {children}
    </Button>
  )

  if (insideOverlayTrigger) {
    return button
  }

  if (props.disabled && disabledReason) {
    return (
      <DisabledTooltip
        disabled
        reason={disabledReason}
        side={tooltipConfig?.side}
        align={tooltipConfig?.align}
      >
        {button}
      </DisabledTooltip>
    )
  }

  if (!tooltipConfig) {
    return button
  }

  return (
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
    >
      {button}
    </Tooltip>
  )
}

export function ButtonGroup({ className, ...props }: ComponentProps<"div">) {
  return (
    <div role="group" {...props} className={cn("ui-button-group", className)} />
  )
}

export function ToggleButton({
  pressed,
  className,
  ...props
}: ButtonProps & { pressed: boolean }) {
  return (
    <Button
      variant="outline"
      {...props}
      aria-pressed={pressed}
      className={cn("ui-toggle", className)}
    />
  )
}

const textElements = {
  display: "h1",
  page: "h1",
  section: "h2",
  subsection: "h3",
  card: "h3",
  body: "p",
  small: "span",
  meta: "span",
  caption: "span",
  label: "span",
  mono: "span",
} as const
export function Text({
  as,
  variant = "body",
  className,
  ...props
}: Omit<ComponentProps<"span">, "ref"> & {
  as?: "span" | "p" | "h1" | "h2" | "h3" | "h4"
  variant?: keyof typeof textElements
}) {
  const Element = as ?? textElements[variant]
  return (
    <Element
      {...props}
      className={cn("ui-text", className)}
      data-variant={variant}
    />
  )
}

export function DisclosureIcon() {
  return <Icon name="chevron" size={16} className="ui-disclosure-icon" />
}
