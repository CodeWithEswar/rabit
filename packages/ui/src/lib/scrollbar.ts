export function clampScroll(value: number, limit: number) {
  return Math.min(Math.max(0, value), Math.max(0, limit))
}

export function scrollbarMetrics(
  viewport: number,
  content: number,
  track: number,
  minimum = 32,
) {
  const range = Math.max(0, content - viewport)
  const size = Math.min(
    track,
    Math.max(minimum, content > 0 ? (track * viewport) / content : track),
  )
  return { range, size, travel: Math.max(0, track - size) }
}

export function scrollbarProgress(offset: number, range: number) {
  return range > 0 ? clampScroll(offset, range) / range : 0
}

export function scrollFromThumb(
  position: number,
  travel: number,
  range: number,
  rtl = false,
) {
  if (travel <= 0) return 0
  const progress = scrollbarProgress(position, travel)
  return (rtl ? 1 - progress : progress) * range
}
