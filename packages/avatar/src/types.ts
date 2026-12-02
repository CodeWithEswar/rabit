export const AVATAR_GENERATOR_VERSION = 1 as const
export const SUPPORTED_AVATAR_VERSIONS = [1] as const
export const AVATAR_VIEWBOX = "0 0 80 80" as const
export const AVATAR_CANVAS_SIZE = 80
export const AVATAR_SAFE_INSET = 12

export const avatarFamilies = [
  "pixel-matrix",
  "modular-blocks",
  "orbit",
  "mosaic",
  "circuit",
  "glyph",
] as const

export type AvatarFamily = (typeof avatarFamilies)[number]

export const avatarSymmetries = [
  "horizontal",
  "vertical",
  "rotational",
  "quadrant",
] as const

export type AvatarSymmetry = (typeof avatarSymmetries)[number]

export const avatarShapes = ["circle", "rounded", "square"] as const
export type AvatarShape = (typeof avatarShapes)[number]

export const avatarSizeMap = {
  xs: 20,
  sm: 24,
  md: 32,
  lg: 40,
  xl: 48,
  "2xl": 64,
  "3xl": 96,
  "4xl": 128,
} as const

export type AvatarSizeToken = keyof typeof avatarSizeMap
export type AvatarSize =
  AvatarSizeToken | 20 | 24 | 32 | 40 | 48 | 64 | 88 | 96 | 128

export type AvatarMode = "light" | "dark"

export type AvatarPalette = {
  id: string
  mode: AvatarMode
  background: string
  foreground: string
  muted: string
}

export type AvatarShapeTone = "foreground" | "muted"

export type AvatarRectNode = {
  kind: "rect"
  x: number
  y: number
  width: number
  height: number
  rx?: number
  tone: AvatarShapeTone
}

export type AvatarCircleNode = {
  kind: "circle"
  cx: number
  cy: number
  r: number
  tone: AvatarShapeTone
  fill?: boolean
  strokeWidth?: number
}

export type AvatarPathNode = {
  kind: "path"
  d: string
  tone: AvatarShapeTone
  fill?: boolean
  strokeWidth?: number
  strokeLinecap?: "round" | "square"
  strokeLinejoin?: "round" | "miter"
}

export type AvatarShapeNode = AvatarRectNode | AvatarCircleNode | AvatarPathNode

export interface AvatarConfig {
  seed: string
  version: number
  palette: AvatarPalette
  family?: AvatarFamily
}

export interface AvatarGeometry {
  viewBox: typeof AVATAR_VIEWBOX
  version: number
  family: AvatarFamily
  symmetry: AvatarSymmetry
  paletteId: string
  background: string
  foreground: string
  muted: string
  density: number
  shapes: readonly AvatarShapeNode[]
}

export interface AvatarMetadata {
  version: number
  family: AvatarFamily
  symmetry: AvatarSymmetry
  density: number
  shapeCount: number
}
