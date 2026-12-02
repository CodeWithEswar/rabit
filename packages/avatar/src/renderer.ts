import type { AvatarGeometry, AvatarShapeNode } from "./types"

function escapeXml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;")
}

function serializeShape(
  shape: AvatarShapeNode,
  geometry: AvatarGeometry,
): string {
  const color = shape.tone === "muted" ? geometry.muted : geometry.foreground

  if (shape.kind === "rect") {
    const rx = shape.rx && shape.rx > 0 ? ` rx="${shape.rx}"` : ""
    return `<rect x="${shape.x}" y="${shape.y}" width="${shape.width}" height="${shape.height}"${rx} fill="${escapeXml(color)}"/>`
  }

  if (shape.kind === "circle") {
    if (shape.fill === false) {
      const sw = shape.strokeWidth ?? 3
      return `<circle cx="${shape.cx}" cy="${shape.cy}" r="${shape.r}" fill="none" stroke="${escapeXml(color)}" stroke-width="${sw}"/>`
    }
    return `<circle cx="${shape.cx}" cy="${shape.cy}" r="${shape.r}" fill="${escapeXml(color)}"/>`
  }

  if (shape.fill === false) {
    const sw = shape.strokeWidth ?? 3.5
    const lc = shape.strokeLinecap
      ? ` stroke-linecap="${shape.strokeLinecap}"`
      : ""
    const lj = shape.strokeLinejoin
      ? ` stroke-linejoin="${shape.strokeLinejoin}"`
      : ""
    return `<path d="${escapeXml(shape.d)}" fill="none" stroke="${escapeXml(color)}" stroke-width="${sw}"${lc}${lj}/>`
  }

  return `<path d="${escapeXml(shape.d)}" fill="${escapeXml(color)}"/>`
}

/**
 * Serializes validated internal avatar geometry into a safe standalone SVG.
 * Never embeds scripts, foreignObject, external URLs, or event attributes.
 */
export function renderAvatarSvg(
  geometry: AvatarGeometry,
  options?: {
    size?: number
    title?: string
  },
): string {
  const size = options?.size ?? 80
  const safeSize =
    Number.isFinite(size) && size >= 16 && size <= 512 ? Math.round(size) : 80
  const titleNode = options?.title
    ? `<title>${escapeXml(options.title)}</title>`
    : ""

  const body = geometry.shapes
    .map((shape) => serializeShape(shape, geometry))
    .join("")

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${geometry.viewBox}" width="${safeSize}" height="${safeSize}" role="img" fill="none">${titleNode}<rect x="0" y="0" width="80" height="80" fill="${escapeXml(geometry.background)}"/>${body}</svg>`
}
