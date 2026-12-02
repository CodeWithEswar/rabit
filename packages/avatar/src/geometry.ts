import {
  AVATAR_CANVAS_SIZE,
  AVATAR_SAFE_INSET,
  avatarFamilies,
  avatarSymmetries,
  type AvatarFamily,
  type AvatarShapeNode,
  type AvatarSymmetry,
} from "./types"

const SEED_PATTERN = /^[0-9a-f]{64}$/
const MAX_ATTEMPTS = 8
const INNER_SPAN = AVATAR_CANVAS_SIZE - AVATAR_SAFE_INSET * 2 // 56 (diagonal half <= 39.6 < 40)

export function isValidAvatarSeed(seed: unknown): seed is string {
  return typeof seed === "string" && SEED_PATTERN.test(seed)
}

export function isSupportedAvatarVersion(version: unknown): version is 1 {
  return version === 1
}

export function roundCoord(value: number): number {
  return Math.round(value * 100) / 100
}

/** Deterministic seed-stream PRNG (Mulberry32 mixed with independent seed words). */
class SeedRng {
  private state: number

  constructor(seed: string, attempt = 0) {
    const a = Number.parseInt(seed.slice(0, 8), 16) >>> 0
    const b = Number.parseInt(seed.slice(8, 16), 16) >>> 0
    const c = Number.parseInt(seed.slice(16, 24), 16) >>> 0
    const d = Number.parseInt(seed.slice(24, 32), 16) >>> 0
    const mixed =
      (a ^ ((b << 7) | (b >>> 25)) ^ c ^ (d + attempt * 0x9e3779b9)) >>> 0
    this.state = mixed === 0 ? 0x6d2b79f5 : mixed
  }

  next(): number {
    this.state = (this.state + 0x6d2b79f5) >>> 0
    let t = this.state
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }

  int(min: number, maxInclusive: number): number {
    return min + Math.floor(this.next() * (maxInclusive - min + 1))
  }

  pick<T>(items: readonly T[]): T {
    return items[this.int(0, items.length - 1)]!
  }

  chance(probability: number): boolean {
    return this.next() < probability
  }
}

function resolveFamily(
  seed: string,
  explicitFamily?: AvatarFamily,
): AvatarFamily {
  if (explicitFamily) return explicitFamily
  const word = Number.parseInt(seed.slice(32, 40), 16) >>> 0
  return avatarFamilies[word % avatarFamilies.length]!
}

function resolveSymmetry(seed: string, family: AvatarFamily): AvatarSymmetry {
  const word = Number.parseInt(seed.slice(40, 48), 16) >>> 0
  if (family === "pixel-matrix") {
    return word % 3 === 0 ? "quadrant" : "horizontal"
  }
  if (family === "orbit") {
    return word % 2 === 0 ? "rotational" : "quadrant"
  }
  return avatarSymmetries[word % avatarSymmetries.length]!
}

function buildPixelMatrix(
  rng: SeedRng,
  symmetry: AvatarSymmetry,
): { shapes: AvatarShapeNode[]; coverage: number } {
  const cols = 5
  const gap = 2
  const cell = (INNER_SPAN - gap * (cols - 1)) / cols // 9.6
  const radius = rng.chance(0.55) ? 2 : 0.75
  const grid: boolean[][] = Array.from({ length: cols }, () =>
    Array(cols).fill(false),
  )

  for (let row = 0; row < cols; row += 1) {
    const maxRow = symmetry === "quadrant" && row > 2 ? 4 - row : row
    for (let col = 0; col <= 2; col += 1) {
      const sourceRow = symmetry === "quadrant" ? maxRow : row
      const on =
        sourceRow === row
          ? rng.chance(col === 2 ? 0.62 : 0.52)
          : (grid[sourceRow]?.[col] ?? false)
      grid[row]![col] = on
      grid[row]![cols - 1 - col] = on
    }
  }

  // Ensure central visual anchor so silhouettes remain cohesive at small sizes.
  if (!grid[1]![2] && !grid[2]![2]) {
    grid[2]![2] = true
  }

  const shapes: AvatarShapeNode[] = []
  let active = 0
  for (let row = 0; row < cols; row += 1) {
    for (let col = 0; col < cols; col += 1) {
      if (!grid[row]![col]) continue
      active += 1
      const tone =
        row === 2 || col === 2 || rng.chance(0.76) ? "foreground" : "muted"
      shapes.push({
        kind: "rect",
        x: roundCoord(AVATAR_SAFE_INSET + col * (cell + gap)),
        y: roundCoord(AVATAR_SAFE_INSET + row * (cell + gap)),
        width: roundCoord(cell),
        height: roundCoord(cell),
        rx: radius,
        tone,
      })
    }
  }

  return { shapes, coverage: active / (cols * cols) }
}

function buildModularBlocks(
  rng: SeedRng,
  symmetry: AvatarSymmetry,
): { shapes: AvatarShapeNode[]; coverage: number } {
  const unit = INNER_SPAN / 4 // 14
  const pad = 1.5
  const shapes: AvatarShapeNode[] = []
  let area = 0

  const addBlock = (
    xUnits: number,
    yUnits: number,
    wUnits: number,
    hUnits: number,
    tone: "foreground" | "muted",
  ) => {
    const x = roundCoord(AVATAR_SAFE_INSET + xUnits * unit + pad)
    const y = roundCoord(AVATAR_SAFE_INSET + yUnits * unit + pad)
    const width = roundCoord(wUnits * unit - pad * 2)
    const height = roundCoord(hUnits * unit - pad * 2)
    shapes.push({ kind: "rect", x, y, width, height, rx: 3, tone })
    area += wUnits * hUnits
  }

  if (symmetry === "vertical") {
    const variants = [
      () => {
        addBlock(0, 0, 2, 1, "foreground")
        addBlock(0, 3, 2, 1, "foreground")
        addBlock(2, 0, 2, 2, rng.chance(0.7) ? "foreground" : "muted")
        addBlock(2, 2, 2, 2, rng.chance(0.7) ? "foreground" : "muted")
      },
      () => {
        addBlock(0, 0, 1, 2, "foreground")
        addBlock(0, 2, 1, 2, "foreground")
        addBlock(1, 1, 2, 2, "muted")
        addBlock(3, 0, 1, 4, "foreground")
      },
    ]
    rng.pick(variants)()
  } else if (symmetry === "rotational") {
    addBlock(0, 0, 2, 1, "foreground")
    addBlock(2, 3, 2, 1, "foreground")
    addBlock(3, 0, 1, 2, "muted")
    addBlock(0, 2, 1, 2, "muted")
    if (rng.chance(0.7)) {
      shapes.push({
        kind: "rect",
        x: roundCoord(40 - 9),
        y: roundCoord(40 - 9),
        width: 18,
        height: 18,
        rx: 3,
        tone: "foreground",
      })
      area += 1.65
    }
  } else {
    // Horizontal / quadrant mirrored modular stacks
    const wideTop = rng.chance(0.55)
    if (wideTop) {
      addBlock(0, 0, 2, 1, "foreground")
      addBlock(2, 0, 2, 1, "foreground")
    } else {
      addBlock(0, 0, 1, 2, "foreground")
      addBlock(3, 0, 1, 2, "foreground")
    }
    const coreWide = rng.chance(0.6)
    if (coreWide) {
      addBlock(1, 1, 2, 2, "foreground")
    } else {
      addBlock(0, 2, 1, 2, "muted")
      addBlock(3, 2, 1, 2, "muted")
      addBlock(1, 1, 1, 2, "foreground")
      addBlock(2, 1, 1, 2, "foreground")
    }
    if (rng.chance(0.65)) {
      addBlock(1, 3, 2, 1, "muted")
    } else {
      addBlock(0, 3, 1, 1, "muted")
      addBlock(3, 3, 1, 1, "muted")
    }
  }

  return { shapes, coverage: area / 16 }
}

function buildOrbit(
  rng: SeedRng,
  symmetry: AvatarSymmetry,
): { shapes: AvatarShapeNode[]; coverage: number } {
  const cx = 40
  const cy = 40
  const shapes: AvatarShapeNode[] = []
  let filledArea = 0

  const outerR = rng.int(22, 26)
  const midR = rng.int(14, 18)
  const coreR = rng.int(5, 8)

  shapes.push({
    kind: "circle",
    cx,
    cy,
    r: outerR,
    tone: "muted",
    fill: false,
    strokeWidth: 3,
  })
  filledArea += 2 * Math.PI * outerR * 3

  // Symmetric arc segments on middle ring
  const arcCount = symmetry === "quadrant" ? 4 : rng.pick([2, 4])
  const arcSpan = rng.chance(0.5) ? Math.PI * 0.42 : Math.PI * 0.65
  const startOffset = rng.int(0, 3) * (Math.PI / 4)

  for (let i = 0; i < arcCount; i += 1) {
    const a0 = startOffset + (i * (Math.PI * 2)) / arcCount
    const a1 = a0 + arcSpan
    const x1 = roundCoord(cx + Math.cos(a0) * midR)
    const y1 = roundCoord(cy + Math.sin(a0) * midR)
    const x2 = roundCoord(cx + Math.cos(a1) * midR)
    const y2 = roundCoord(cy + Math.sin(a1) * midR)
    const largeArc = arcSpan > Math.PI ? 1 : 0
    shapes.push({
      kind: "path",
      d: `M ${x1} ${y1} A ${midR} ${midR} 0 ${largeArc} 1 ${x2} ${y2}`,
      tone: "foreground",
      fill: false,
      strokeWidth: 4.5,
      strokeLinecap: "round",
    })
    filledArea += midR * arcSpan * 4.5
  }

  shapes.push({
    kind: "circle",
    cx,
    cy,
    r: coreR,
    tone: "foreground",
    fill: true,
  })
  filledArea += Math.PI * coreR * coreR

  const dotCount = symmetry === "rotational" ? 2 : 4
  const dotAngle = startOffset + Math.PI / 4
  for (let i = 0; i < dotCount; i += 1) {
    const angle = dotAngle + (i * (Math.PI * 2)) / dotCount
    shapes.push({
      kind: "circle",
      cx: roundCoord(cx + Math.cos(angle) * outerR),
      cy: roundCoord(cy + Math.sin(angle) * outerR),
      r: 3.5,
      tone: "foreground",
      fill: true,
    })
    filledArea += Math.PI * 3.5 * 3.5
  }

  return { shapes, coverage: filledArea / (INNER_SPAN * INNER_SPAN) }
}

function trianglePath(
  x: number,
  y: number,
  size: number,
  orientation: 0 | 1 | 2 | 3,
): string {
  const x2 = roundCoord(x + size)
  const y2 = roundCoord(y + size)
  const xr = roundCoord(x)
  const yr = roundCoord(y)
  switch (orientation) {
    case 0:
      return `M ${xr} ${yr} L ${x2} ${yr} L ${xr} ${y2} Z`
    case 1:
      return `M ${xr} ${yr} L ${x2} ${yr} L ${x2} ${y2} Z`
    case 2:
      return `M ${x2} ${yr} L ${x2} ${y2} L ${xr} ${y2} Z`
    case 3:
      return `M ${xr} ${yr} L ${x2} ${y2} L ${xr} ${y2} Z`
  }
}

function buildMosaic(
  rng: SeedRng,
  symmetry: AvatarSymmetry,
): { shapes: AvatarShapeNode[]; coverage: number } {
  const cell = INNER_SPAN / 4 // 14
  const shapes: AvatarShapeNode[] = []
  let activeUnits = 0

  // Define 2x2 top-left quadrant cells and mirror cleanly.
  for (let row = 0; row < 2; row += 1) {
    for (let col = 0; col < 2; col += 1) {
      if (!rng.chance(0.8)) continue
      const orient = rng.int(0, 3) as 0 | 1 | 2 | 3
      const tone = rng.chance(0.75) ? "foreground" : "muted"

      const coords: [number, number, 0 | 1 | 2 | 3][] =
        symmetry === "rotational"
          ? [
              [row, col, orient],
              [col, 3 - row, ((orient + 1) % 4) as 0 | 1 | 2 | 3],
              [3 - row, 3 - col, ((orient + 2) % 4) as 0 | 1 | 2 | 3],
              [3 - col, row, ((orient + 3) % 4) as 0 | 1 | 2 | 3],
            ]
          : [
              [row, col, orient],
              [row, 3 - col, (orient ^ 1) as 0 | 1 | 2 | 3],
              [3 - row, col, (orient ^ 3) as 0 | 1 | 2 | 3],
              [3 - row, 3 - col, (orient ^ 2) as 0 | 1 | 2 | 3],
            ]

      for (const [r, c, o] of coords) {
        shapes.push({
          kind: "path",
          d: trianglePath(
            AVATAR_SAFE_INSET + c * cell,
            AVATAR_SAFE_INSET + r * cell,
            cell,
            o,
          ),
          tone,
          fill: true,
        })
        activeUnits += 0.5
      }
    }
  }

  return { shapes, coverage: activeUnits / 16 }
}

function buildCircuit(
  rng: SeedRng,
  symmetry: AvatarSymmetry,
): { shapes: AvatarShapeNode[]; coverage: number } {
  const shapes: AvatarShapeNode[] = []
  let area = 0

  // Center node
  const hubSize = rng.int(10, 12)
  shapes.push({
    kind: "rect",
    x: roundCoord(40 - hubSize / 2),
    y: roundCoord(40 - hubSize / 2),
    width: hubSize,
    height: hubSize,
    rx: 2.5,
    tone: "foreground",
  })
  area += hubSize * hubSize

  const reachX = rng.int(16, 22)
  const reachY = rng.int(14, 22)
  const midX = rng.int(9, 13)
  const elbowY = rng.int(6, 12)

  const branchSpecs =
    symmetry === "vertical"
      ? [
          { sx: -1, sy: -1 },
          { sx: -1, sy: 1 },
          { sx: 1, sy: 0 },
        ]
      : [
          { sx: -1, sy: -1 },
          { sx: 1, sy: -1 },
          { sx: -1, sy: 1 },
          { sx: 1, sy: 1 },
        ]

  for (const { sx, sy } of branchSpecs) {
    const startX = 40 + sx * (hubSize / 2)
    const startY = 40 + sy * (sy === 0 ? 0 : 2)
    const p1x = roundCoord(40 + sx * midX)
    const endX = roundCoord(40 + sx * reachX)
    const endY = roundCoord(40 + sy * (sy === 0 ? 0 : reachY))
    const p1y = roundCoord(40 + sy * elbowY)

    const d =
      sy === 0
        ? `M ${roundCoord(startX)} ${roundCoord(startY)} L ${endX} ${roundCoord(startY)}`
        : `M ${roundCoord(startX)} ${roundCoord(startY)} L ${p1x} ${roundCoord(startY)} L ${p1x} ${p1y} L ${endX} ${p1y} L ${endX} ${endY}`

    shapes.push({
      kind: "path",
      d,
      tone: rng.chance(0.75) ? "foreground" : "muted",
      fill: false,
      strokeWidth: 3.5,
      strokeLinecap: "round",
      strokeLinejoin: "round",
    })
    shapes.push({
      kind: "circle",
      cx: endX,
      cy: endY,
      r: 3.8,
      tone: "foreground",
      fill: true,
    })
    area += (reachX + reachY) * 3.5 + 45
  }

  // Secondary vertical rails
  if (rng.chance(0.7)) {
    shapes.push({
      kind: "path",
      d: `M 40 ${40 - hubSize / 2} L 40 16 M 40 ${40 + hubSize / 2} L 40 64`,
      tone: "muted",
      fill: false,
      strokeWidth: 3.5,
      strokeLinecap: "round",
    })
    shapes.push({
      kind: "circle",
      cx: 40,
      cy: 16,
      r: 3.2,
      tone: "foreground",
      fill: true,
    })
    shapes.push({
      kind: "circle",
      cx: 40,
      cy: 64,
      r: 3.2,
      tone: "foreground",
      fill: true,
    })
    area += 140
  }

  return { shapes, coverage: area / (INNER_SPAN * INNER_SPAN) }
}

function buildGlyph(
  rng: SeedRng,
  symmetry: AvatarSymmetry,
): { shapes: AvatarShapeNode[]; coverage: number } {
  const shapes: AvatarShapeNode[] = []
  let area = 0

  const topWidth = rng.int(34, 48)
  const barThickness = rng.int(7, 9)
  const sideGap = rng.int(7, 11)
  const leftX = roundCoord(40 - topWidth / 2)
  const rightX = roundCoord(40 + topWidth / 2 - barThickness)

  // Symmetric outer pillars
  const pillarHeight = rng.int(36, 48)
  const pillarTop = roundCoord(40 - pillarHeight / 2)
  shapes.push({
    kind: "rect",
    x: leftX,
    y: pillarTop,
    width: barThickness,
    height: pillarHeight,
    rx: 2.5,
    tone: "foreground",
  })
  shapes.push({
    kind: "rect",
    x: rightX,
    y: pillarTop,
    width: barThickness,
    height: pillarHeight,
    rx: 2.5,
    tone: symmetry === "vertical" ? "muted" : "foreground",
  })
  area += 2 * barThickness * pillarHeight

  // Inner bridge / keystone motif
  const bridgeMode = rng.int(0, 2)
  if (bridgeMode === 0) {
    shapes.push({
      kind: "rect",
      x: roundCoord(leftX + barThickness + 3),
      y: roundCoord(40 - barThickness / 2),
      width: roundCoord(topWidth - barThickness * 2 - 6),
      height: barThickness,
      rx: 2,
      tone: "foreground",
    })
    shapes.push({
      kind: "rect",
      x: roundCoord(40 - barThickness / 2),
      y: pillarTop,
      width: barThickness,
      height: roundCoord(pillarHeight * 0.45),
      rx: 2,
      tone: "muted",
    })
    area += 300
  } else if (bridgeMode === 1) {
    shapes.push({
      kind: "path",
      d: `M ${leftX + barThickness} ${pillarTop + 4} L 40 ${40 + sideGap} L ${rightX} ${pillarTop + 4}`,
      tone: "foreground",
      fill: false,
      strokeWidth: barThickness - 1,
      strokeLinecap: "round",
      strokeLinejoin: "round",
    })
    shapes.push({
      kind: "circle",
      cx: 40,
      cy: roundCoord(pillarTop + pillarHeight - 6),
      r: 4.5,
      tone: "muted",
      fill: true,
    })
    area += 420
  } else {
    shapes.push({
      kind: "rect",
      x: roundCoord(40 - (topWidth - barThickness * 2 - 6) / 2),
      y: pillarTop,
      width: roundCoord(topWidth - barThickness * 2 - 6),
      height: barThickness,
      rx: 2,
      tone: "foreground",
    })
    shapes.push({
      kind: "rect",
      x: roundCoord(40 - (topWidth - barThickness * 2 - 6) / 2),
      y: roundCoord(pillarTop + pillarHeight - barThickness),
      width: roundCoord(topWidth - barThickness * 2 - 6),
      height: barThickness,
      rx: 2,
      tone: "muted",
    })
    shapes.push({
      kind: "circle",
      cx: 40,
      cy: 40,
      r: 5,
      tone: "foreground",
      fill: true,
    })
    area += 440
  }

  return { shapes, coverage: area / (INNER_SPAN * INNER_SPAN) }
}

function deterministicFallbackShapes(): {
  shapes: readonly AvatarShapeNode[]
  density: number
} {
  return {
    shapes: [
      {
        kind: "rect",
        x: 18,
        y: 18,
        width: 18,
        height: 18,
        rx: 3,
        tone: "foreground",
      },
      {
        kind: "rect",
        x: 44,
        y: 18,
        width: 18,
        height: 18,
        rx: 3,
        tone: "foreground",
      },
      {
        kind: "rect",
        x: 18,
        y: 44,
        width: 18,
        height: 18,
        rx: 3,
        tone: "muted",
      },
      {
        kind: "rect",
        x: 44,
        y: 44,
        width: 18,
        height: 18,
        rx: 3,
        tone: "foreground",
      },
    ],
    density: 0.41,
  }
}

function passesQualityGate(
  shapes: readonly AvatarShapeNode[],
  coverage: number,
): boolean {
  if (shapes.length < 3 || shapes.length > 36) return false
  if (coverage < 0.16 || coverage > 0.74) return false

  for (const shape of shapes) {
    if (shape.kind === "rect") {
      if (
        shape.x < AVATAR_SAFE_INSET - 0.5 ||
        shape.y < AVATAR_SAFE_INSET - 0.5 ||
        shape.x + shape.width > AVATAR_CANVAS_SIZE - AVATAR_SAFE_INSET + 0.5 ||
        shape.y + shape.height > AVATAR_CANVAS_SIZE - AVATAR_SAFE_INSET + 0.5
      ) {
        return false
      }
    } else if (shape.kind === "circle") {
      if (
        shape.cx - shape.r < AVATAR_SAFE_INSET - 4 ||
        shape.cy - shape.r < AVATAR_SAFE_INSET - 4 ||
        shape.cx + shape.r > AVATAR_CANVAS_SIZE - AVATAR_SAFE_INSET + 4 ||
        shape.cy + shape.r > AVATAR_CANVAS_SIZE - AVATAR_SAFE_INSET + 4
      ) {
        return false
      }
    }
  }

  return true
}

export function generateFamilyGeometry(
  seed: string,
  explicitFamily?: AvatarFamily,
): {
  family: AvatarFamily
  symmetry: AvatarSymmetry
  density: number
  shapes: readonly AvatarShapeNode[]
} {
  const family = resolveFamily(seed, explicitFamily)
  const symmetry = resolveSymmetry(seed, family)

  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt += 1) {
    const rng = new SeedRng(seed, attempt)
    const candidate =
      family === "pixel-matrix"
        ? buildPixelMatrix(rng, symmetry)
        : family === "modular-blocks"
          ? buildModularBlocks(rng, symmetry)
          : family === "orbit"
            ? buildOrbit(rng, symmetry)
            : family === "mosaic"
              ? buildMosaic(rng, symmetry)
              : family === "circuit"
                ? buildCircuit(rng, symmetry)
                : buildGlyph(rng, symmetry)

    if (passesQualityGate(candidate.shapes, candidate.coverage)) {
      return {
        family,
        symmetry,
        density: roundCoord(candidate.coverage),
        shapes: candidate.shapes,
      }
    }
  }

  const fallback = deterministicFallbackShapes()
  return {
    family,
    symmetry,
    density: fallback.density,
    shapes: fallback.shapes,
  }
}
