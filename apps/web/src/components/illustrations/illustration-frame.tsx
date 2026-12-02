import { cn } from "@rabit/ui/lib/utils"
import type { ReactNode } from "react"

import {
  getRabitAsset,
  rabitSpritePath,
  type AssetAnimation,
  type AssetName,
} from "@/lib/assets"

import type {
  IllustrationAppearance,
  IllustrationSize,
  ImageAccessibility,
} from "./illustration-types"

interface FrameProps {
  size: IllustrationSize
  animation?: AssetAnimation | null
  className?: string
  children: ReactNode
}

export function IllustrationFrame({
  size,
  animation,
  className,
  children,
}: FrameProps) {
  return (
    <span
      className={cn("rabit-illustration", className)}
      data-size={size}
      data-motion={animation ?? undefined}
    >
      {children}
    </span>
  )
}

type AssetImageProps = ImageAccessibility & {
  name: AssetName
  appearance?: IllustrationAppearance
  className?: string
  priority?: boolean
}

export function AssetImage({
  name,
  appearance,
  className,
  priority,
  decorative,
  alt,
}: AssetImageProps) {
  const asset = getRabitAsset(name)
  const label = decorative ? undefined : (alt ?? asset.alt)

  if (asset.theme === "adaptive" && !appearance) {
    return (
      <svg
        className={className}
        data-rabit-asset={asset.id}
        width={asset.width}
        height={asset.height}
        viewBox={`0 0 ${asset.width} ${asset.height}`}
        role={decorative ? undefined : "img"}
        aria-label={label}
        aria-hidden={decorative || undefined}
        focusable="false"
      >
        <use href={`${rabitSpritePath}#${asset.id}`} />
      </svg>
    )
  }

  return (
    // Fixed artwork and explicit light/dark samples use the downloadable SVGs.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      className={className}
      src={asset.path}
      width={asset.width}
      height={asset.height}
      alt={label ?? ""}
      aria-hidden={decorative || undefined}
      decoding="async"
      loading={priority ? "eager" : "lazy"}
      fetchPriority={priority ? "high" : undefined}
      style={appearance ? { colorScheme: appearance } : undefined}
    />
  )
}
