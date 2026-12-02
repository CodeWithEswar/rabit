import {
  AVATAR_GENERATOR_VERSION,
  generateAvatar,
  isSupportedAvatarVersion,
  isValidAvatarSeed,
  resolveAvatarSizePx,
  selectAvatarPalette,
  type AvatarFamily,
  type AvatarMode,
  type AvatarShape,
  type AvatarShapeNode,
  type AvatarSize,
} from "@rabit/avatar"
import {
  Children,
  cloneElement,
  isValidElement,
  type ComponentProps,
  type ReactElement,
  type ReactNode,
} from "react"
import { cn } from "../lib/utils"
import { ScrollArea } from "./layout"

export type BadgeTone =
  "note" | "information" | "success" | "warning" | "danger"
export function Badge({
  tone = "note",
  className,
  ...props
}: ComponentProps<"span"> & { tone?: BadgeTone }) {
  return (
    <span {...props} className={cn("ui-badge", className)} data-tone={tone} />
  )
}
export function Tag({ className, ...props }: ComponentProps<"span">) {
  return <Badge {...props} className={cn("ui-tag", className)} />
}
export function Chip({
  className,
  children,
  ...props
}: ComponentProps<"button">) {
  return (
    <button
      {...props}
      type="button"
      className={cn("ui-badge ui-chip", className)}
    >
      {children}
    </button>
  )
}

export type AvatarProps = {
  seed?: string | null
  version?: number | null
  src?: string
  name: string
  decorative?: boolean
  loading?: boolean
  size?: AvatarSize
  shape?: AvatarShape
  family?: AvatarFamily
  mode?: AvatarMode
  className?: string
}

function renderGeometryShape(
  shape: AvatarShapeNode,
  index: number,
  fg: string,
  muted: string,
) {
  const color = shape.tone === "muted" ? muted : fg

  if (shape.kind === "rect") {
    return (
      <rect
        key={index}
        x={shape.x}
        y={shape.y}
        width={shape.width}
        height={shape.height}
        rx={shape.rx}
        fill={color}
      />
    )
  }

  if (shape.kind === "circle") {
    return (
      <circle
        key={index}
        cx={shape.cx}
        cy={shape.cy}
        r={shape.r}
        fill={shape.fill === false ? "none" : color}
        stroke={shape.fill === false ? color : undefined}
        strokeWidth={
          shape.fill === false ? (shape.strokeWidth ?? 3) : undefined
        }
      />
    )
  }

  return (
    <path
      key={index}
      d={shape.d}
      fill={shape.fill === false ? "none" : color}
      stroke={shape.fill === false ? color : undefined}
      strokeWidth={
        shape.fill === false ? (shape.strokeWidth ?? 3.5) : undefined
      }
      strokeLinecap={shape.fill === false ? shape.strokeLinecap : undefined}
      strokeLinejoin={shape.fill === false ? shape.strokeLinejoin : undefined}
    />
  )
}

export function Avatar({
  seed,
  version = AVATAR_GENERATOR_VERSION,
  src,
  name,
  decorative = false,
  loading = false,
  size = 32,
  shape = "circle",
  family,
  mode,
  className,
}: AvatarProps) {
  const pixelSize = resolveAvatarSizePx(size)
  const resolvedVersion = version ?? AVATAR_GENERATOR_VERSION
  const canRenderGeometry =
    !loading &&
    isValidAvatarSeed(seed) &&
    isSupportedAvatarVersion(resolvedVersion)

  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word.charAt(0))
    .join("")
    .toUpperCase()

  const accessibilityProps = decorative
    ? ({ "aria-hidden": true } as const)
    : ({ role: "img", "aria-label": name } as const)

  let geometricSvg: ReactNode = null
  if (canRenderGeometry && seed) {
    const fixedPalette = mode ? selectAvatarPalette(seed, mode) : null
    const palette = fixedPalette ?? {
      id: "theme-tokens",
      mode: "dark" as const,
      background: "var(--avatar-background, var(--surface-elevated))",
      foreground: "var(--avatar-foreground, var(--foreground))",
      muted: "var(--avatar-muted, var(--text-secondary))",
    }
    const geometry = generateAvatar({
      seed,
      version: resolvedVersion,
      palette,
      family,
    })

    geometricSvg = (
      <svg
        viewBox={geometry.viewBox}
        width={pixelSize}
        height={pixelSize}
        aria-hidden="true"
        fill="none"
        data-avatar-family={geometry.family}
        data-avatar-version={geometry.version}
      >
        <rect x={0} y={0} width={80} height={80} fill={geometry.background} />
        {geometry.shapes.map((item, index) =>
          renderGeometryShape(item, index, geometry.foreground, geometry.muted),
        )}
      </svg>
    )
  }

  return (
    <span
      className={cn("ui-avatar", className)}
      style={{ width: pixelSize, height: pixelSize }}
      data-shape={shape}
      data-loading={loading ? "true" : undefined}
      {...accessibilityProps}
    >
      {loading ? null : geometricSvg ? (
        geometricSvg
      ) : src ? (
        // A trusted generated source can be an SVG data URL. The wrapper supplies the accessible name.
        <img
          src={src}
          width={pixelSize}
          height={pixelSize}
          alt=""
          loading="lazy"
        />
      ) : (
        <span aria-hidden="true">{initials || "?"}</span>
      )}
    </span>
  )
}

export function AvatarGroup({
  label,
  max,
  size,
  className,
  children,
  ...props
}: ComponentProps<"div"> & {
  label: string
  max?: number
  size?: AvatarSize
}) {
  const items = Children.toArray(children)
  const visible =
    typeof max === "number" && max >= 0 ? items.slice(0, max) : items
  const overflowCount =
    typeof max === "number" && max >= 0 ? Math.max(0, items.length - max) : 0
  const overflowPx = resolveAvatarSizePx(size)

  return (
    <div
      {...props}
      className={cn("ui-avatar-group", className)}
      role="group"
      aria-label={label}
    >
      {visible.map((child) =>
        size !== undefined && isValidElement<AvatarProps>(child)
          ? cloneElement(child as ReactElement<AvatarProps>, { size })
          : child,
      )}
      {overflowCount > 0 && (
        <span
          className="ui-avatar ui-avatar-overflow"
          style={{ width: overflowPx, height: overflowPx }}
          aria-label={`${overflowCount} more`}
        >
          +{overflowCount}
        </span>
      )}
    </div>
  )
}
export function CountIndicator({
  count,
  max = 99,
  label,
}: {
  count: number
  max?: number
  label?: string
}) {
  return (
    <span
      className="ui-count"
      aria-label={label ? `${count} ${label}` : undefined}
    >
      {count > max ? `${max}+` : count}
    </span>
  )
}

export function KeyValue({
  label,
  value,
  className,
}: {
  label: ReactNode
  value: ReactNode
  className?: string
}) {
  return (
    <div className={cn("ui-key-value", className)}>
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  )
}
export function DescriptionList({ className, ...props }: ComponentProps<"dl">) {
  return <dl {...props} className={cn("ui-description-list", className)} />
}

export function Timeline({
  items,
}: {
  items: readonly {
    id: string
    title: ReactNode
    date?: ReactNode
    description?: ReactNode
  }[]
}) {
  return (
    <ol className="ui-timeline">
      {items.map((item) => (
        <li key={item.id}>
          <strong>{item.title}</strong>
          {item.date && <span>{item.date}</span>}
          {item.description && <p>{item.description}</p>}
        </li>
      ))}
    </ol>
  )
}

export function ListItem({
  leading,
  trailing,
  className,
  children,
  ...props
}: ComponentProps<"li"> & { leading?: ReactNode; trailing?: ReactNode }) {
  return (
    <li {...props} className={cn("ui-list-item", className)}>
      {leading}
      <span>{children}</span>
      {trailing}
    </li>
  )
}

export function Table({
  label,
  striped,
  stickyHeader,
  className,
  ...props
}: ComponentProps<"table"> & {
  label: string
  striped?: boolean
  stickyHeader?: boolean
}) {
  return (
    <ScrollArea
      className="ui-table-region"
      label={label}
      data-native-scrollbar="compact"
    >
      <table
        {...props}
        className={cn("ui-table", className)}
        data-striped={striped || undefined}
        data-sticky={stickyHeader || undefined}
      />
    </ScrollArea>
  )
}
export function TableHeader(props: ComponentProps<"thead">) {
  return <thead {...props} />
}
export function TableBody(props: ComponentProps<"tbody">) {
  return <tbody {...props} />
}
export function TableRow(props: ComponentProps<"tr">) {
  return <tr {...props} />
}
export function TableCell({
  header,
  numeric,
  scope,
  ...props
}: ComponentProps<"td"> & {
  header?: boolean
  numeric?: boolean
  scope?: ComponentProps<"th">["scope"]
}) {
  return header ? (
    <th {...props} scope={scope ?? "col"} data-numeric={numeric || undefined} />
  ) : (
    <td {...props} data-numeric={numeric || undefined} />
  )
}
export function TableCaption(props: ComponentProps<"caption">) {
  return <caption {...props} />
}
