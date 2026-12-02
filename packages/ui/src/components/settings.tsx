import {
  cloneElement,
  isValidElement,
  type ComponentProps,
  type ReactElement,
  type ReactNode,
} from "react"
import { Icon } from "../icons/icon"
import type { IconName } from "../icons/registry"
import { cn } from "../lib/utils"
import { BevelFrame } from "./layout"

export type SettingsCardVariant =
  "standard" | "compact" | "profile" | "form" | "readonly" | "destructive"

export function SettingsCard({
  as = "section",
  variant = "standard",
  depth,
  className,
  innerClassName,
  children,
  ...props
}: ComponentProps<"section"> & {
  as?: "section" | "div" | "article"
  variant?: SettingsCardVariant
  depth?: "none" | "subtle" | "medium" | "strong"
  innerClassName?: string
}) {
  return (
    <BevelFrame
      as={as}
      depth={depth ?? (variant === "profile" ? "medium" : "subtle")}
      data-settings-variant={variant}
      className={cn("ui-settings-card", className)}
      innerClassName={cn("ui-settings-card-inner", innerClassName)}
      {...props}
    >
      {children}
    </BevelFrame>
  )
}

export function SettingsCardHeader({
  icon,
  title,
  description,
  action,
  titleId,
  className,
}: {
  icon?: IconName | ReactNode
  title: ReactNode
  description?: ReactNode
  action?: ReactNode
  titleId?: string
  className?: string
}) {
  const renderedIcon =
    typeof icon === "string" ? <Icon name={icon as IconName} size={20} /> : icon

  return (
    <header className={cn("ui-settings-card-header", className)}>
      <div className="ui-settings-card-title-group">
        {renderedIcon && (
          <span className="ui-settings-card-icon" aria-hidden="true">
            {renderedIcon}
          </span>
        )}
        <div className="ui-settings-card-copy">
          <h2 id={titleId} className="ui-settings-card-title">
            {title}
          </h2>
          {description && (
            <p className="ui-settings-card-description">{description}</p>
          )}
        </div>
      </div>
      {action && <div className="ui-settings-card-action">{action}</div>}
    </header>
  )
}

export function SettingsCardContent({
  className,
  ...props
}: ComponentProps<"div">) {
  return (
    <div {...props} className={cn("ui-settings-card-content", className)} />
  )
}

export function SettingsCardFooter({
  className,
  ...props
}: ComponentProps<"footer">) {
  return (
    <footer {...props} className={cn("ui-settings-card-footer", className)} />
  )
}

export function SettingsRow({
  icon,
  label,
  description,
  value,
  control,
  disclosure = false,
  destructive = false,
  asChild = false,
  className,
  children,
  ...props
}: ComponentProps<"div"> & {
  icon?: IconName | ReactNode
  label: ReactNode
  description?: ReactNode
  value?: ReactNode
  control?: ReactNode
  disclosure?: boolean
  destructive?: boolean
  asChild?: boolean
}) {
  const renderedIcon =
    typeof icon === "string" ? <Icon name={icon as IconName} size={18} /> : icon

  const hasTrailing = Boolean(
    value || control || disclosure || (!asChild && children),
  )
  const content = (
    <>
      <div className="ui-settings-row-main">
        {renderedIcon && (
          <span className="ui-settings-row-icon" aria-hidden="true">
            {renderedIcon}
          </span>
        )}
        <div className="ui-settings-row-copy">
          <div className="ui-settings-row-label">{label}</div>
          {description && (
            <div className="ui-settings-row-description">{description}</div>
          )}
        </div>
      </div>
      {hasTrailing && (
        <div className="ui-settings-row-trailing">
          {value && <span className="ui-settings-row-value">{value}</span>}
          {control}
          {!asChild && children}
          {disclosure && (
            <span className="ui-settings-row-disclosure" aria-hidden="true">
              <Icon name="arrow" size={16} />
            </span>
          )}
        </div>
      )}
    </>
  )

  if (asChild && isValidElement<{ className?: string }>(children)) {
    const child = children as ReactElement<{
      className?: string
      "data-destructive"?: boolean
    }>
    return cloneElement(
      child,
      {
        ...props,
        "data-destructive": destructive || undefined,
        className: cn(
          "ui-settings-row ui-settings-row-link",
          className,
          child.props.className,
        ),
      },
      content,
    )
  }

  return (
    <div
      {...props}
      data-destructive={destructive || undefined}
      className={cn("ui-settings-row", className)}
    >
      {content}
    </div>
  )
}
