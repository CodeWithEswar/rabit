export const rabitMotion = {
  ease: {
    standard: [0.22, 1, 0.36, 1],
    precise: [0.25, 0.1, 0.25, 1],
    exit: [0.4, 0, 1, 1],
    smooth: [0.65, 0, 0.35, 1],
  },
  duration: {
    instant: 0.1,
    micro: 0.14,
    hover: 0.18,
    standard: 0.24,
    panel: 0.32,
    gesture: 0.45,
    reveal: 0.55,
    product: 0.65,
    portal: 1.1,
  },
  spring: {
    responsive: { type: "spring", stiffness: 320, damping: 32, mass: 0.8 },
    carousel: { type: "spring", stiffness: 280, damping: 32, mass: 0.9 },
    soft: { type: "spring", stiffness: 150, damping: 26, mass: 1 },
  },
  behaviors: ["Peek", "Hop", "Trace", "Focus", "Portal"],
} as const

export type RabitBehavior = (typeof rabitMotion.behaviors)[number]
