import { createElement, type ComponentProps, type ReactNode } from "react"
import { cn } from "../lib/utils"

export type SurfaceVariant =
  | "flat"
  | "raised"
  | "inset"
  | "framed"
  | "elevated"
  | "canvas"
  | "solid"
  | "interactive"
  | "outline"

export type SurfaceDepth = "none" | "subtle" | "medium" | "strong"
type SurfaceElement = "div" | "section" | "article" | "aside" | "figure"
type SurfaceOptions<Element extends SurfaceElement> = {
  as?: Element
  variant?: SurfaceVariant
  depth?: SurfaceDepth
  innerClassName?: string
}
type SurfaceProps<Element extends SurfaceElement = "div"> =
  ComponentProps<Element> & SurfaceOptions<Element>

export function Surface<Element extends SurfaceElement = "div">({
  as,
  variant = "flat",
  depth,
  className,
  innerClassName,
  children,
  ...props
}: SurfaceProps<Element>) {
  return createElement(
    as ?? "div",
    {
      ...props,
      className: cn("ui-surface", className),
      "data-surface": variant,
      "data-depth": depth,
    },
    variant === "framed" ? (
      <div className={cn("ui-bevel-frame-inner", innerClassName)}>
        {children}
      </div>
    ) : (
      children
    ),
  )
}

export function BevelFrame<Element extends SurfaceElement = "div">(
  props: ComponentProps<Element> & Omit<SurfaceOptions<Element>, "variant">,
) {
  return <Surface<Element> {...props} variant="framed" />
}

export function Card({
  variant = "raised",
  className,
  ...props
}: SurfaceProps) {
  return (
    <Surface
      {...props}
      className={cn("ui-card", className)}
      variant={variant}
    />
  )
}
export function CardHeader({ className, ...props }: ComponentProps<"div">) {
  return <div {...props} className={cn("ui-card-header", className)} />
}
export function CardContent({ className, ...props }: ComponentProps<"div">) {
  return <div {...props} className={cn("ui-card-content", className)} />
}
export function CardFooter({ className, ...props }: ComponentProps<"div">) {
  return <div {...props} className={cn("ui-card-footer", className)} />
}

export function Panel({
  variant = "raised",
  className,
  ...props
}: SurfaceProps) {
  return (
    <Surface
      {...props}
      className={cn("ui-panel", className)}
      variant={variant}
    />
  )
}
export function InsetPanel(props: Omit<SurfaceProps, "variant">) {
  return <Panel {...props} variant="inset" />
}

export function Section({
  heading,
  children,
  className,
  ...props
}: ComponentProps<"section"> & { heading?: ReactNode }) {
  return (
    <section {...props} className={cn("ui-section", className)}>
      {heading && <h2>{heading}</h2>}
      {children}
    </section>
  )
}

export function StatCard({
  label,
  value,
  description,
  className,
}: {
  label: string
  value: ReactNode
  description?: string
  className?: string
}) {
  return (
    <Card className={className}>
      <CardContent>
        <dl className="ui-stat">
          <dt>{label}</dt>
          <dd>{value}</dd>
        </dl>
        {description && <p className="ui-field-description">{description}</p>}
      </CardContent>
    </Card>
  )
}

export function Separator({
  orientation = "horizontal",
  decorative = false,
  className,
  ...props
}: ComponentProps<"div"> & {
  orientation?: "horizontal" | "vertical"
  decorative?: boolean
}) {
  return (
    <div
      {...props}
      role={decorative ? undefined : "separator"}
      aria-hidden={decorative || undefined}
      aria-orientation={decorative ? undefined : orientation}
      data-orientation={orientation}
      className={cn("ui-separator", className)}
    />
  )
}

export function Container({
  width = "content",
  className,
  ...props
}: ComponentProps<"div"> & { width?: "narrow" | "content" | "wide" }) {
  return (
    <div
      {...props}
      data-width={width}
      className={cn("ui-container", className)}
    />
  )
}

type Gap = 4 | 8 | 12 | 16 | 20 | 24 | 32 | 40 | 48 | 64
type LayoutProps = ComponentProps<"div"> & { gap?: Gap }
export function Stack({ gap = 12, className, style, ...props }: LayoutProps) {
  return (
    <div
      {...props}
      className={cn("ui-stack", className)}
      style={{ gap, ...style }}
    />
  )
}
export function Cluster({ gap = 8, className, style, ...props }: LayoutProps) {
  return (
    <div
      {...props}
      className={cn("ui-cluster", className)}
      style={{ gap, ...style }}
    />
  )
}
export function ResponsiveGrid({
  gap = 12,
  minimum = 200,
  className,
  style,
  ...props
}: LayoutProps & { minimum?: number }) {
  return (
    <div
      {...props}
      className={cn("ui-grid", className)}
      style={{
        gap,
        gridTemplateColumns: `repeat(auto-fit, minmax(min(100%, ${minimum}px), 1fr))`,
        ...style,
      }}
    />
  )
}

export function ScrollArea({
  label,
  className,
  ...props
}: ComponentProps<"div"> & { label: string }) {
  return (
    <div
      {...props}
      className={cn("ui-scroll-area", className)}
      role="region"
      aria-label={label}
      tabIndex={0}
    />
  )
}
