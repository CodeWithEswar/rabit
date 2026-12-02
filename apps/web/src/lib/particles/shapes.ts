export const desktopParticleCount = 150_000
export const mobileParticleCount = 70_000
export const mobileWidth = 760
export const stride = 16

type Point = [number, number, number]
type Volume = { center: Point; radius: Point; tilt?: number }
export type ShapeMask = { coordinates: Float32Array; aspect: number }

export function seededRandom(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0
    let value = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    value ^= value + Math.imul(value ^ (value >>> 7), 61 | value)
    return ((value ^ (value >>> 14)) >>> 0) / 4_294_967_296
  }
}

export function buildMask(
  pixels: Uint8ClampedArray,
  width: number,
  height: number,
): ShapeMask {
  const occupied: number[] = []
  let left = width
  let right = -1
  let top = height
  let bottom = -1
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (pixels[(y * width + x) * 4 + 3]! < 160) continue
      occupied.push(x, y)
      left = Math.min(left, x)
      right = Math.max(right, x)
      top = Math.min(top, y)
      bottom = Math.max(bottom, y)
    }
  }
  if (!occupied.length) throw new Error("The SVG mask is empty")
  const size = right - left + 1
  const coordinates = new Float32Array(occupied.length)
  for (let i = 0; i < occupied.length; i += 2) {
    coordinates[i] = ((occupied[i]! - (left + right) / 2) * 2) / size
    coordinates[i + 1] = (((top + bottom) / 2 - occupied[i + 1]!) * 2) / size
  }
  return { coordinates, aspect: size / (bottom - top + 1) }
}

export async function sampleSvg(url: string, signal: AbortSignal) {
  const response = await fetch(url, { signal })
  if (!response.ok) throw new Error("Rabit silhouette asset unavailable")
  const document = new DOMParser().parseFromString(
    await response.text(),
    "image/svg+xml",
  )
  const svg = document.documentElement
  const viewBox = svg.getAttribute("viewBox")?.split(/\s+/).map(Number)
  const geometry = svg.querySelector("path")?.getAttribute("d")
  if (
    !geometry ||
    !viewBox ||
    viewBox.length !== 4 ||
    viewBox.some((value) => !Number.isFinite(value))
  )
    throw new Error("Rabit silhouette asset is invalid")
  const [left, top, width, height] = viewBox as [number, number, number, number]
  if (width <= 0 || height <= 0)
    throw new Error("Invalid silhouette dimensions")
  const size = 720
  const canvas = window.document.createElement("canvas")
  canvas.width = size
  canvas.height = Math.ceil((size * height) / width)
  const context = canvas.getContext("2d", { willReadFrequently: true })
  if (!context) throw new Error("SVG sampling is unavailable")
  const scale = size / width
  context.setTransform(scale, 0, 0, scale, -left * scale, -top * scale)
  context.fill(new Path2D(geometry), "evenodd")
  return buildMask(
    context.getImageData(0, 0, canvas.width, canvas.height).data,
    canvas.width,
    canvas.height,
  )
}

const tau = 2 * Math.PI
const volumes: readonly Volume[] = [
  { center: [0, 0.13, 0], radius: [0.64, 0.48, 0.4] },
  { center: [-0.48, 0.8, -0.04], radius: [0.17, 0.59, 0.15], tilt: 0.53 },
  { center: [0.49, 0.78, -0.045], radius: [0.18, 0.56, 0.15], tilt: -0.58 },
  { center: [0, -0.49, -0.09], radius: [0.43, 0.39, 0.31] },
  { center: [-0.32, -0.69, 0.13], radius: [0.19, 0.14, 0.21] },
  { center: [0.33, -0.69, 0.13], radius: [0.19, 0.14, 0.21] },
  { center: [-0.42, -0.48, -0.22], radius: [0.14, 0.14, 0.16] },
]

function gaussian(random: () => number) {
  return (
    Math.sqrt(-2 * Math.log(Math.max(0.00001, random()))) *
    Math.cos(tau * random())
  )
}

function maskPoint(mask: ShapeMask, random: () => number) {
  const index = Math.floor(random() * (mask.coordinates.length / 2)) * 2
  return [mask.coordinates[index]!, mask.coordinates[index + 1]!] as const
}

function onVolume(volume: Volume, random: () => number, fill = false): Point {
  const azimuth = random() * tau
  const nz = random() * 2 - 1
  const radial = Math.sqrt(1 - nz * nz) * (fill ? Math.pow(random(), 0.55) : 1)
  const [rx, ry, rz] = volume.radius
  const [cx, cy, cz] = volume.center
  const x = Math.cos(azimuth) * radial * rx
  const y = Math.sin(azimuth) * radial * ry
  const z = nz * rz * (fill ? Math.pow(random(), 0.44) : 1)
  const cos = Math.cos(volume.tilt ?? 0)
  const sin = Math.sin(volume.tilt ?? 0)
  return [cx + x * cos - y * sin, cy + x * sin + y * cos, cz + z]
}

function mascotSurface(random: () => number): Point {
  const selection = random()
  const volume =
    volumes[
      selection < 0.44
        ? 0
        : selection < 0.57
          ? 1
          : selection < 0.7
            ? 2
            : selection < 0.9
              ? 3
              : selection < 0.945
                ? 4
                : selection < 0.99
                  ? 5
                  : 6
    ]!
  return onVolume(volume, random)
}

function discoveryPoint(mask: ShapeMask, random: () => number): Point {
  const selection = random()
  if (selection < 0.12) {
    const radius = 1.1 + random() * 1.1
    const angle = random() * tau
    const z = (random() - 0.5) * 2.25
    return [
      Math.cos(angle) * radius + Math.sin(z * 2.4) * 0.23,
      Math.sin(angle) * radius * 0.72 + 0.22,
      z,
    ]
  }
  if (selection < 0.68) {
    const [x, y] = maskPoint(mask, random)
    return [x * 0.91, y * 0.91 + 0.22, gaussian(random) * 0.23]
  }
  const region = random()
  return onVolume(
    volumes[
      region < 0.34
        ? 0
        : region < 0.52
          ? 1
          : region < 0.7
            ? 2
            : region < 0.91
              ? 3
              : Math.floor(4 + random() * 3)
    ]!,
    random,
    true,
  )
}

function vortexPoint(random: () => number): Point {
  if (random() < 0.13)
    return [
      gaussian(random) * 0.15,
      gaussian(random) * 0.11,
      gaussian(random) * 0.15,
    ]
  const radius = 0.16 + 2.1 * Math.pow(random(), 0.62)
  const spiral = 3.1 * Math.log(radius + 0.3)
  if (random() < 0.74) {
    const angle =
      spiral +
      (random() < 0.5 ? 0 : Math.PI) +
      gaussian(random) * (0.13 + radius * 0.09)
    return [
      radius * Math.cos(angle),
      gaussian(random) * (0.025 + radius * 0.045),
      radius * Math.sin(angle),
    ]
  }
  let angle = random() * tau
  for (let attempt = 0; attempt < 6; attempt++) {
    if (random() < 0.3 + 0.7 * (0.5 + 0.5 * Math.cos(2 * (angle - spiral))))
      break
    angle =
      attempt === 5 ? spiral + (random() < 0.5 ? 0 : Math.PI) : random() * tau
  }
  return [
    radius * Math.cos(angle),
    gaussian(random) * (0.035 + radius * 0.056),
    radius * Math.sin(angle),
  ]
}

function portalPoint(random: () => number): Point {
  const half = random() < 0.5 ? 0 : Math.PI
  const angle = half + 0.085 + random() * (Math.PI - 0.17)
  const radius =
    random() < 0.35
      ? 1.91 + random() * 0.135
      : 1.25 + Math.pow(random(), 0.7) * 0.92
  return [
    radius * Math.cos(angle),
    -0.66 + gaussian(random) * 0.025,
    radius * Math.sin(angle),
  ]
}

// Five GPU attributes in one interleaved buffer. A row always belongs to the same grain.
export function buildParticleBuffer(
  title: ShapeMask,
  logo: ShapeMask,
  count: number,
) {
  const random = seededRandom(0x52ab17)
  const data = new Float32Array(count * stride)
  for (let index = 0; index < count; index++) {
    const offset = index * stride
    const seeds = [random(), random(), random(), random()]
    const role = seeds[3]!
    if (role < 0.02) {
      const distant: Point = [
        (random() - 0.5) * 16,
        (random() - 0.5) * 10,
        -1.7 - random() * 3,
      ]
      for (let shape = 0; shape < 4; shape++)
        data.set(distant, offset + 3 * shape)
    } else {
      const [x, y] = maskPoint(title, random)
      data.set(
        [
          x + (random() - 0.5) * 0.0032,
          y + (random() - 0.5) * 0.0032,
          (random() - 0.5) * 0.019,
        ],
        offset,
      )
      data.set(discoveryPoint(logo, random), offset + 3)
      data.set(vortexPoint(random), offset + 6)
      data.set(
        role > 0.6864 ? portalPoint(random) : mascotSurface(random),
        offset + 9,
      )
    }
    data.set(seeds, offset + 12)
  }
  return data
}

export function plateau(value: number) {
  return Math.min(1, Math.max(0, (value - 0.18) / 0.64))
}

export function storyProgress(y: number, stops: readonly number[]) {
  const final = stops.length - 1
  if (y >= stops[final]!) return final
  for (let i = 0; i < final; i++) {
    if (y < stops[i + 1]!)
      return (
        i + plateau((y - stops[i]!) / Math.max(1, stops[i + 1]! - stops[i]!))
      )
  }
  return 0
}

export function approach(
  value: number,
  target: number,
  seconds: number,
  strength = 4.5,
) {
  return value + (target - value) * (1 - Math.exp(-strength * seconds))
}

export function reduceParticleCount(active: number, capacity: number) {
  return Math.max(Math.ceil(capacity * 0.4), Math.floor((active * 82) / 100))
}

export function pointerPosition(
  x: number,
  y: number,
  bounds: Pick<DOMRect, "left" | "top" | "width" | "height">,
) {
  return [
    (2 * (x - bounds.left)) / Math.max(1, bounds.width) - 1,
    1 - (2 * (y - bounds.top)) / Math.max(1, bounds.height),
  ] as const
}
