import {
  generateFamilyGeometry,
  isSupportedAvatarVersion,
  isValidAvatarSeed,
} from "./geometry"
import { selectAvatarPalette } from "./palette"
import {
  AVATAR_GENERATOR_VERSION,
  AVATAR_VIEWBOX,
  type AvatarConfig,
  type AvatarFamily,
  type AvatarGeometry,
  type AvatarMetadata,
  type AvatarMode,
  type AvatarSize,
  avatarSizeMap,
} from "./types"

const GEOMETRY_CACHE_LIMIT = 512
const geometryCache = new Map<string, AvatarGeometry>()

function cacheKey(config: AvatarConfig): string {
  return `${config.version}:${config.seed}:${config.family ?? "auto"}:${config.palette.id}:${config.palette.background}:${config.palette.foreground}:${config.palette.muted}`
}

/**
 * Generates pure, deterministic monochrome geometric artwork for a validated avatar seed.
 */
export function generateAvatar(config: AvatarConfig): AvatarGeometry {
  if (!isSupportedAvatarVersion(config.version)) {
    throw new Error(`Unsupported avatar generator version: ${config.version}`)
  }
  if (!isValidAvatarSeed(config.seed)) {
    throw new Error("Invalid avatar seed format")
  }

  const key = cacheKey(config)
  const cached = geometryCache.get(key)
  if (cached) {
    // Refresh LRU order concisely.
    geometryCache.delete(key)
    geometryCache.set(key, cached)
    return cached
  }

  const built = generateFamilyGeometry(config.seed, config.family)
  const geometry: AvatarGeometry = {
    viewBox: AVATAR_VIEWBOX,
    version: config.version,
    family: built.family,
    symmetry: built.symmetry,
    paletteId: config.palette.id,
    background: config.palette.background,
    foreground: config.palette.foreground,
    muted: config.palette.muted,
    density: built.density,
    shapes: built.shapes,
  }

  if (geometryCache.size >= GEOMETRY_CACHE_LIMIT) {
    const oldest = geometryCache.keys().next().value
    if (oldest) geometryCache.delete(oldest)
  }
  geometryCache.set(key, geometry)
  return geometry
}

export function getAvatarMetadata(
  seed: string,
  version: number = AVATAR_GENERATOR_VERSION,
  mode: AvatarMode = "dark",
  family?: AvatarFamily,
): AvatarMetadata {
  const geometry = generateAvatar({
    seed,
    version,
    palette: selectAvatarPalette(seed, mode),
    family,
  })
  return {
    version: geometry.version,
    family: geometry.family,
    symmetry: geometry.symmetry,
    density: geometry.density,
    shapeCount: geometry.shapes.length,
  }
}

export function resolveAvatarSizePx(size: AvatarSize | undefined): number {
  if (size === undefined) return avatarSizeMap.md
  if (typeof size === "number") return size
  return avatarSizeMap[size]
}

export function clearAvatarGeometryCache(): void {
  geometryCache.clear()
}
