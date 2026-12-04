import type { ComponentProps, ReactNode } from "react"
import { Icon, type IconName } from "../icons"
import { cn } from "../lib/utils"

const calloutIcons = {
  information: "alert",
  note: "book",
  tip: "brain",
  important: "bell",
  warning: "alert",
  danger: "alert",
  success: "check",
} as const satisfies Record<string, IconName>
export type CalloutVariant = keyof typeof calloutIcons

export function Callout({
  title,
  variant = "note",
  children,
  className,
  ...props
}: Omit<ComponentProps<"div">, "title"> & {
  title?: ReactNode
  variant?: CalloutVariant
}) {
  return (
    <div {...props} className={cn("ui-callout", className)} data-tone={variant}>
      <Icon name={calloutIcons[variant]} size={18} />
      <div>
        {title && <strong>{title}</strong>}
        {children && <div>{children}</div>}
      </div>
    </div>
  )
}

export function Alert(props: ComponentProps<typeof Callout>) {
  return <Callout role="alert" variant="warning" {...props} />
}

export function InlineMessage({
  variant = "information",
  children,
  className,
  ...props
}: ComponentProps<"p"> & { variant?: CalloutVariant }) {
  return (
    <p
      {...props}
      className={cn("ui-inline-message", className)}
      data-tone={variant}
    >
      <Icon name={calloutIcons[variant]} size={16} />
      <span className="ui-inline-message-body">{children}</span>
    </p>
  )
}

export function Skeleton({ className, ...props }: ComponentProps<"span">) {
  return (
    <span
      {...props}
      aria-hidden="true"
      className={cn("ui-skeleton", className)}
    />
  )
}

const loaderSizes = {
  xs: 12,
  sm: 16,
  md: 18,
  lg: 24,
} as const satisfies Record<string, IconName | number>

export interface LoaderProps {
  size?: "xs" | "sm" | "md" | "lg"
  label?: string
  className?: string
}

export function Loader({ size = "sm", label, className }: LoaderProps) {
  return (
    <span
      role={label ? "status" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={cn("ui-loader", className)}
      data-size={size}
    >
      <Icon
        name="loading"
        size={loaderSizes[size]}
        className="ui-loader-icon"
      />
    </span>
  )
}

export function Spinner({
  label = "Loading",
  className,
  ...props
}: ComponentProps<"span"> & { label?: string }) {
  return (
    <span {...props} className={cn("ui-spinner-host", className)}>
      <Loader size="sm" label={label} />
    </span>
  )
}

function progressValue(value: number, max: number) {
  const total = Number.isFinite(max) && max > 0 ? max : 100
  return (
    Math.min(total, Math.max(0, Number.isFinite(value) ? value : 0)) / total
  )
}

export function Progress({
  value,
  max = 100,
  label,
  className,
  ...props
}: Omit<ComponentProps<"progress">, "max" | "value"> & {
  label: string
  max?: number
  value?: number
}) {
  return (
    <progress
      {...props}
      aria-label={label}
      max={max > 0 ? max : 100}
      value={value}
      className={cn("ui-progress", className)}
    />
  )
}

export function CircularProgress({
  value,
  max = 100,
  label,
  size = 52,
}: {
  value: number
  max?: number
  label: string
  size?: number
}) {
  const ratio = progressValue(value, max)
  return (
    <span
      className="ui-circular-progress"
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(ratio * 100)}
      style={{ width: size, height: size }}
    >
      <svg aria-hidden="true" viewBox="0 0 40 40" fill="none">
        <circle className="ui-progress-track" cx="20" cy="20" r="17" />
        <circle
          className="ui-progress-ring"
          cx="20"
          cy="20"
          r="17"
          pathLength="100"
          strokeDasharray={`${ratio * 100} 100`}
          transform="rotate(-90 20 20)"
        />
      </svg>
      <span aria-hidden="true">{Math.round(ratio * 100)}%</span>
    </span>
  )
}

export function StatusIndicator({
  status,
  children,
  className,
  ...props
}: ComponentProps<"span"> & {
  status: "success" | "warning" | "danger" | "note" | "information"
}) {
  return (
    <span {...props} className={cn("ui-status", className)} data-tone={status}>
      <span aria-hidden="true" />
      {children}
    </span>
  )
}
