const ink = "var(--ink)"
export const paper = "var(--paper)"
export const silver = "var(--silver)"
export const mid = "var(--mid)"
export const dark = "var(--dark)"
export const signal = "var(--signal)"
export const quiet = "var(--quiet)"
export const ground = "var(--ground)"

export const palette = `<style>:root{--ink:#18181b;--paper:#fafafa;--silver:#d4d4d8;--mid:#a1a1aa;--dark:#52525b;--signal:#27272a;--quiet:#71717a;--ground:#e4e4e7;--mark:#18181b}
@media(prefers-color-scheme:dark){:root{--paper:#f4f4f5;--silver:#c2c2c8;--mid:#91919a;--dark:#52525b;--signal:#e4e4e7;--quiet:#a1a1aa;--ground:#27272a;--mark:#fafafa}}</style>`

function paint(fill, stroke, weight) {
  return ` fill="${fill}" stroke="${stroke}"${weight === 2.4 || stroke === "none" ? "" : ` stroke-width="${weight}"`}`
}

export const path = (d, fill = "none", stroke = ink, weight = 2.4) =>
  `<path d="${d}"${paint(fill, stroke, weight)}/>`

export const rect = (
  x,
  y,
  width,
  height,
  radius,
  fill = paper,
  stroke = ink,
  weight = 2.4,
) =>
  `<rect x="${x}" y="${y}" width="${width}" height="${height}" rx="${radius}"${paint(fill, stroke, weight)}/>`

export const ellipse = (
  x,
  y,
  rx,
  ry,
  fill = paper,
  stroke = ink,
  weight = 2.4,
) =>
  `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}"${paint(fill, stroke, weight)}/>`

export const circle = (
  x,
  y,
  radius,
  fill = paper,
  stroke = ink,
  weight = 2.4,
) => `<circle cx="${x}" cy="${y}" r="${radius}"${paint(fill, stroke, weight)}/>`

export const group = (transform, content) =>
  `<g transform="${transform}">${content}</g>`
export const at = (x, y, ...contents) =>
  group(`translate(${x} ${y})`, contents.join(""))
export const mark = (d, fill = ink) => path(d, fill, "none")

export function motionPart(enabled, part, drawing) {
  return enabled ? `<g data-scene-part="${part}">${drawing}</g>` : drawing
}

export function shadow(x, y, width, height = 5) {
  return ellipse(x, y, width, height, ground, "none")
}

export function sparkle(x, y, radius = 6, fill = signal) {
  return at(
    x,
    y,
    mark(
      `M0-${radius}Q1 -1 ${radius} 0 1 1 0 ${radius}Q-1 1 -${radius} 0 -1 -1 0-${radius}Z`,
      fill,
    ),
  )
}

export function sprig(x, y, scale = 1, mirrored = false) {
  return group(
    `translate(${x} ${y}) scale(${mirrored ? -scale : scale} ${scale})`,
    path(
      "M2 0C3-12 0-22-8-30M2-2C9-11 15-14 23-15M2-5C-3-13-10-16-17-16",
      "none",
      quiet,
      1.8,
    ) +
      path(
        "M-6-22C-14-20-18-28-17-35C-8-34-4-29-6-22ZM11-7C11-15 18-20 25-19C24-10 17-6 11-7ZM-7-8C-14-7-20-12-22-19C-15-20-8-16-7-8Z",
        silver,
        quiet,
        1.65,
      ),
  )
}

const earsByAngle = {
  swept: [
    path(
      "M-19-15C-35-15-58-29-66-43C-73-55-63-61-53-57C-37-51-20-36-12-24Z",
      silver,
    ),
    path(
      "M-7-22C-20-29-39-49-44-64C-48-76-41-82-32-77C-18-70-4-48 7-25Z",
      paper,
    ),
    path("M-30-67C-21-59-10-44-4-34", "none", mid, 2),
  ],
  upright: [
    path(
      "M-18-18C-31-32-38-56-35-70C-33-80-25-83-19-74C-11-62-9-39-6-25Z",
      paper,
    ),
    path("M0-22C-2-38 2-62 13-76C20-85 29-82 29-70C29-55 20-36 11-23Z", paper),
    path("M-25-69C-24-54-19-43-15-35M20-70C15-60 10-46 8-37", "none", mid, 2),
  ],
  drooped: [
    path(
      "M-22-15C-35-19-53-16-68-20C-82-24-81-35-68-39C-49-43-29-35-12-26Z",
      silver,
    ),
    path(
      "M-7-22C-23-26-39-34-49-45C-58-56-51-63-41-60C-25-56-9-41 5-26Z",
      paper,
    ),
    path("M-43-50C-32-43-23-36-15-32", "none", mid, 2),
  ],
}

const eyes = {
  open:
    ellipse(5, 3, 3.6, 5, ink, "none") + ellipse(27, 5, 3.3, 4.7, ink, "none"),
  closed: path("M0 5q5 4 10-1m12 2q5 4 9-1", "none", ink, 2.3),
  curious:
    ellipse(5, 2, 3.6, 5.3, ink, "none") +
    ellipse(27, 1, 3.3, 4.8, ink, "none") +
    path("M23-9q4-3 8-1", "none", ink, 1.55),
  wink:
    path("M0 4q5 4 10-1", "none", ink, 2.3) +
    ellipse(27, 5, 3.3, 4.7, ink, "none"),
}

const mouths = {
  calm: path("M20 15q-1 4-6 4m6-4q2 4 6 2", "none", ink, 1.65),
  smile: path("M16 16q5 3 11 0-3 9-7 7-3-1-4-7Z", ink, ink, 1.4),
  worried: path("M16 20q4-5 8-1", "none", ink, 1.65),
  sleep: path("M19 15q-1 5-6 4", "none", ink, 1.6),
}

export function head({
  angle = "swept",
  expression = "open",
  mood = "calm",
  tilt = 0,
  accessory = "",
  motion = false,
} = {}) {
  const [farEar, ...nearEar] = earsByAngle[angle]
  const drawing =
    motionPart(motion, "far-ear", farEar) +
    motionPart(motion, "ears", nearEar.join("")) +
    path(
      "M-36 0C-32-17-19-26 0-26C18-26 32-15 36-1C43 5 44 16 38 23C31 32 11 34-7 32C-27 30-40 21-39 10C-39 6-38 2-36 0Z",
      paper,
    ) +
    path("M-31 17Q-27 23-20 25", "none", silver, 2.1) +
    motionPart(motion && expression !== "closed", "eyes", eyes[expression]) +
    mark("M16 12Q20 10 24 12Q25 14 20 17Q16 16 16 12Z") +
    mouths[mood] +
    accessory
  return group(`rotate(${tilt})`, motionPart(motion, "head", drawing))
}

const bodies = {
  sit:
    ellipse(-46, 43, 10, 9, silver) +
    path(
      "M-25 17C-40 28-47 41-45 55C-44 66-30 69-11 69H9C21 69 22 61 16 57L6 53C19 39 11 24-2 17Z",
      paper,
    ) +
    path("M-29 44C-12 42-8 52-13 59M-20 63h7", "none", ink, 1.8),
  stand:
    ellipse(-31, 48, 10, 8, silver) +
    path(
      "M-24 17C-31 28-30 47-24 60L-27 65C-28 69-23 71-17 70H-9L-4 62L0 67C4 72 16 72 20 68C24 64 16 60 13 59C15 48 15 30 5 20Z",
      paper,
    ) +
    path("M-6 48Q-10 54-8 61", "none", ink, 1.8),
  crouch:
    ellipse(-54, 39, 10, 8, silver) +
    path(
      "M-25 19C-44 24-55 35-54 47C-54 57-43 60-25 59L-6 59C3 64 17 62 19 57C21 52 14 48 9 47C11 36 1 23-12 20Z",
      paper,
    ) +
    path("M-36 45q14-7 20 5", "none", ink, 1.85),
  rest:
    ellipse(-60, 24, 10, 8, silver) +
    path(
      "M-23 13C-39 14-55 17-59 29C-64 45-48 53-31 51L-7 50C4 55 16 54 20 48C23 43 16 38 8 36L-4 21Z",
      paper,
    ) +
    path("M-42 35Q-29 28-19 39", "none", ink, 1.8),
  leap:
    ellipse(-83, 21, 10, 8, silver) +
    path(
      "M-27 13C-49 9-68 11-81 23L-95 33C-104 40-103 48-96 48C-90 48-83 42-76 39L-82 50C-85 58-77 61-67 54L-50 42C-34 43-19 39-9 30Z",
      paper,
    ) +
    path("M-69 29q11-6 19-4", "none", ink, 1.65),
  rear: path(
    "M-24 16C-38 26-44 42-39 55C-34 67-15 69 4 69C23 68 35 60 32 48C30 33 19 22 8 17Z",
    signal,
    "none",
  ),
}

const paws = {
  lap: "M4 35q11 9 6 18c10-2 20 2 18 8-2 6-17 6-24 3",
  reach: "M6 39c10 1 21-5 24-9 3-4 8-2 9 2 2 7-10 19-24 21",
  point: "M7 40c12 2 17-11 19-19 1-4 6-5 8-2 5 7-1 26-15 32",
  wave: "M-17 36c-9-3-17-12-20-23-2-6-7-8-11-4-5 6 1 24 14 34l6 4",
  waveHigh:
    "M-16 34c-12-6-20-19-23-33-2-7-8-8-12-4-6 6-4 19 3 30 5 8 11 14 18 18",
  hold: "M5 38c10 4 18 2 23-2 5-5 11-3 10 3-2 10-14 15-25 13",
  hug: "M4 34c10 9 17 12 24 10 5-1 9 3 6 7-6 7-20 7-30 0",
  chin: "M6 40c3-6 5-12 9-16 2-3 7-3 9 0 4 7 0 17-8 25",
  gesture: "M0 49c8 1 15-2 23-7l6-4c4-2 9 0 9 4-1 7-9 13-18 16-5 2-11 2-16 0",
  folded: "M-18 40q11 8 19 6 7-2 9 2 1 6-7 9-13 5-24-2",
  read: "M9 40q14-2 24 0c5 1 5 6 2 8q-10 7-25 4",
  typing: "M7 36q12 8 23 6c7-1 10 4 6 8q-8 6-29 2",
  grip: "M5 36c10 4 17 3 22-3 4-5 11-2 11 3 0 5-6 11-12 12-6 1-11 0-16-1",
  sleep: "M-8 38c13-5 24-5 28 0 5 7-10 10-19 8",
  stretch: "M-2 22C12 21 25 22 34 25C42 28 43 34 39 37C35 40 28 36 20 35L-4 34",
  celebrate:
    "M-16 35c-11-1-21-12-25-24-2-6-8-7-11-2-4 9 5 29 22 39m37-12c12-3 25-15 30-25 4-6 10-3 9 3-1 13-14 30-29 36",
}

export function rabbit(
  x,
  y,
  {
    pose = "sit",
    paw = "lap",
    size = 1,
    flip = false,
    behind = "",
    over = "",
    ...face
  } = {},
) {
  const gesture = face.motion && paw === "chin" ? "gesture" : paw
  const arm = gesture ? path(paws[gesture], paper) : ""
  return group(
    `translate(${x} ${y}) scale(${flip ? -size : size} ${size})`,
    behind +
      bodies[pose] +
      head(face) +
      motionPart(face.motion, "paw", over + arm),
  )
}

export function backpack() {
  return (
    path("M-23 23C-35 16-50 25-51 41L-51 57C-51 65-45 67-36 67L-23 65Z", dark) +
    path("M-47 47l16-4 2 13-16 4Z", mid) +
    path("M-40 29q9-9 17 0", "none", ink, 4)
  )
}

export function helmet() {
  return (
    path(
      "M-34-11C-34-29-16-39 1-36C14-34 23-26 26-15L35-13C39-11 38-6 31-5L-34-4C-41-4-42-10-34-11Z",
      silver,
    ) +
    path(
      "M-19-13c1-10 5-17 10-21m18 20c-1-7-4-13-8-17M-34-10l60-5",
      "none",
      ink,
      1.85,
    )
  )
}

export function headphones() {
  return (
    path("M-34 5c-5-15 1-23 12-29", "none", ink, 4.5) +
    ellipse(-33, 12, 10, 13, dark) +
    ellipse(-35, 12, 4.5, 7.5, silver, ink, 1.5) +
    path("M-26 19c7 12 22 15 34 13", "none", ink, 2) +
    ellipse(11, 31, 4.5, 2, mid, ink, 1.4)
  )
}

export function speech(x, y, width = 52, dots = false) {
  const pointer = width - 16
  return at(
    x,
    y,
    path(
      `M14 0H${width - 14}c8 0 14 6 14 14s-6 14-14 14H${pointer - 8}l-10 9 1-9H14C6 28 0 22 0 14S6 0 14 0Z`,
      paper,
    ),
    dots
      ? [0.32, 0.5, 0.68]
          .map((point) => circle(width * point, 14, 2.1, ink, "none"))
          .join("")
      : "",
  )
}

export function wifi(x, y, { off = false, size = 1 } = {}) {
  return group(
    `translate(${x} ${y}) scale(${size})`,
    path(
      "M-26-9a38 38 0 0 1 52 0M-17 0a25 25 0 0 1 34 0M-8 9a12 12 0 0 1 15-1",
      "none",
      signal,
      3.5,
    ) +
      circle(0, 17, 2.9, signal, "none") +
      (off ? path("M15 9l11 11m0-11L15 20", "none", signal, 2.8) : ""),
  )
}

export function padlock(x, y, size = 1) {
  return group(
    `translate(${x} ${y}) scale(${size})`,
    path("M-6-1v-6a6 6 0 0 1 12 0v6", "none", ink, 2.15) +
      rect(-10, -2, 20, 16, 3, paper) +
      circle(0, 5, 2, ink, "none") +
      path("M0 6v3", "none", ink, 1.75),
  )
}

export function laptop(x, y, size = 1, flip = false) {
  return group(
    `translate(${x} ${y}) scale(${flip ? -size : size} ${size})`,
    path("M-5 2q1-4 5-4h55q6 0 4 6L45 38H-17Z", dark) +
      path("M-22 38h69v4q0 3-4 3h-62q-5 0-5-4Z", mid) +
      ellipse(20, 17, 4.3, 3.4, paper, "none"),
  )
}

export function books(x, y, size = 1) {
  return group(
    `translate(${x} ${y}) scale(${size})`,
    rect(0, 34, 84, 15, 5, dark) +
      rect(4, 37, 59, 9, 3, paper, "none") +
      rect(7, 19, 76, 15, 4, silver) +
      rect(19, 22, 60, 9, 2, paper, "none") +
      group(
        "rotate(-8 45 20)",
        rect(15, 6, 65, 15, 4, mid) + rect(20, 9, 53, 8, 2, paper, "none"),
      ) +
      path("M8 41h44m-24-15h39M30 14l34-5", "none", mid, 1.2),
  )
}

export function warning(x, y, size = 1) {
  return group(
    `translate(${x} ${y}) scale(${size})`,
    path("M-4-23q4-7 8 0l24 40q3 6-4 6h-48q-7 0-4-6Z", silver) +
      path("M0-11V3", "none", ink, 3.5) +
      circle(0, 12, 2, ink, "none"),
  )
}

export function tool(x, y, kind = "wrench") {
  return at(
    x,
    y,
    kind === "wrench"
      ? path(
          "M-21 17 0-4C-2-13 5-23 14-22l-5 8 6 6 8-5C24-4 15 3 7 1l-22 23q-4 4-7 0-3-3 1-7Z",
          silver,
        )
      : path(
          "M-20 18-8 6-4 8 10-7l2-7 5-4 3 3-4 5-6 3L-3 10l2 4-12 12q-4 4-7 1-4-4 0-9Z",
          mid,
        ),
  )
}
