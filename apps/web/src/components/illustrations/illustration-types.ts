import type { AssetNameIn } from "@/lib/assets"

export type IllustrationName = AssetNameIn<
  "landing" | "errors" | "empty" | "states"
>
export type IllustrationSize = "sm" | "md" | "lg" | "xl"
export type IllustrationAppearance = "light" | "dark"

export type ImageAccessibility =
  { decorative: true; alt?: never } | { decorative?: false; alt?: string }

export type RabitIllustrationProps = ImageAccessibility & {
  name: IllustrationName
  size?: IllustrationSize
  appearance?: IllustrationAppearance
  className?: string
  priority?: boolean
  animate?: boolean
}
