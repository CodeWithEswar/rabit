import type {
  MotionChartMode,
  MotionEntity,
  MotionEvent,
  MotionScenario,
  MotionSegment,
} from "../../core/contracts"
import { positiveModuloNumber } from "./solvers/races-circular"

export interface EvaluatedEntityState {
  id: string
  label: string
  role: MotionEntity["role"]
  length: number
  direction: 1 | -1
  positionMeters: number
  rearMeters: number
  distanceTravelledMeters: number
  currentVelocityMps: number
  isResting: boolean
  isFinished: boolean
  lapCount: number
  angularRadians: number
  angularDegrees: number
}

export interface EvaluatedMotionSnapshot {
  elapsedSeconds: number
  entities: readonly EvaluatedEntityState[]
  separationMeters: number
  activeEventIds: readonly string[]
}

export function evaluateEntityAtTime(
  entity: MotionEntity,
  t: number,
  circumferenceMeters?: number,
  domainLengthMeters?: number,
): EvaluatedEntityState {
  if (entity.segments.length === 0) {
    return {
      id: entity.id,
      label: entity.label,
      role: entity.role,
      length: entity.length,
      direction: entity.direction,
      positionMeters: 0,
      rearMeters: -entity.length * entity.direction,
      distanceTravelledMeters: 0,
      currentVelocityMps: 0,
      isResting: false,
      isFinished: false,
      lapCount: 0,
      angularRadians: 0,
      angularDegrees: 0,
    }
  }

  let position = entity.segments[0]!.startPosition
  let velocity = 0
  let travelled = 0
  let isResting = false

  for (const seg of entity.segments) {
    if (t <= seg.startTime) break
    const segEnd = Math.min(t, seg.endTime)
    const dt = Math.max(0, segEnd - seg.startTime)
    position = seg.startPosition + seg.velocity * dt
    travelled += Math.abs(seg.velocity) * dt
    if (t >= seg.startTime && t <= seg.endTime) {
      velocity = seg.velocity
      isResting = seg.velocity === 0
    }
  }

  const lastSeg = entity.segments[entity.segments.length - 1]!
  const isFinished = t >= lastSeg.endTime
  if (isFinished && entity.role !== "track") {
    position =
      lastSeg.startPosition +
      lastSeg.velocity * Math.max(0, lastSeg.endTime - lastSeg.startTime)
    velocity = 0
  }

  let wrappedPos = position
  let lapCount = 0
  let angularRadians = 0
  let angularDegrees = 0

  if (circumferenceMeters && circumferenceMeters > 0) {
    wrappedPos = positiveModuloNumber(position, circumferenceMeters)
    lapCount = Math.floor(travelled / circumferenceMeters)
    const frac = wrappedPos / circumferenceMeters
    angularRadians = frac * Math.PI * 2
    angularDegrees = frac * 360
  }

  if (domainLengthMeters && entity.role === "primary" && isFinished && !circumferenceMeters) {
    // Preserve exact physical end state without clamping past explicit simulation segments
    wrappedPos = position
  }

  return {
    id: entity.id,
    label: entity.label,
    role: entity.role,
    length: entity.length,
    direction: entity.direction,
    positionMeters: circumferenceMeters ? wrappedPos : position,
    rearMeters:
      (circumferenceMeters ? wrappedPos : position) -
      entity.length * entity.direction,
    distanceTravelledMeters: travelled,
    currentVelocityMps: velocity,
    isResting,
    isFinished,
    lapCount,
    angularRadians,
    angularDegrees,
  }
}

export function evaluateMotionAtTime(
  scenario: MotionScenario,
  elapsedSeconds: number,
): EvaluatedMotionSnapshot {
  const clampedT = Math.max(0, Math.min(scenario.duration, elapsedSeconds))
  const entities = scenario.entities.map((e) =>
    evaluateEntityAtTime(
      e,
      clampedT,
      scenario.circumferenceMeters,
      scenario.domainLengthMeters,
    ),
  )

  const primary = entities[0]
  const secondary = entities[1]
  const separationMeters =
    primary && secondary
      ? scenario.circumferenceMeters
        ? Math.min(
            Math.abs(primary.positionMeters - secondary.positionMeters),
            scenario.circumferenceMeters -
              Math.abs(primary.positionMeters - secondary.positionMeters),
          )
        : Math.abs(primary.positionMeters - secondary.positionMeters)
      : 0

  const activeEventIds = scenario.events
    .filter((ev) => Math.abs(ev.time - clampedT) <= Math.max(0.05, scenario.duration * 0.015))
    .map((ev) => ev.id)

  return {
    elapsedSeconds: clampedT,
    entities,
    separationMeters,
    activeEventIds,
  }
}

export function buildConstantMotionScenario(params: {
  id?: string
  speedKmph: number
  durationHours: number
}): MotionScenario {
  const speedMps = (params.speedKmph * 5) / 18
  const durationSec = Math.max(1, params.durationHours * 3600)
  const distM = speedMps * durationSec
  return {
    id: params.id ?? "constant-speed",
    kind: "constant-speed",
    title: "Constant-Speed Linear Motion",
    subtitle: `${params.speedKmph} km/h for ${params.durationHours} h`,
    duration: durationSec,
    distanceUnit: "km",
    timeUnit: "h",
    speedUnit: "kmph",
    domainLengthMeters: Math.max(1000, distM),
    formulaLatex: `d = ${params.speedKmph} \\times ${params.durationHours} = ${(params.speedKmph * params.durationHours).toFixed(1).replace(/\.0$/, "")}\\text{ km}`,
    entities: [
      {
        id: "vehicle-1",
        label: `Vehicle (${params.speedKmph} km/h)`,
        role: "primary",
        length: 0,
        direction: 1,
        segments: [
          {
            startTime: 0,
            endTime: durationSec,
            startPosition: 0,
            velocity: speedMps,
          },
        ],
      },
    ],
    events: [
      {
        id: "start",
        time: 0,
        kind: "start",
        title: "Departure",
        description: "Motion begins at origin x = 0.",
        position: 0,
      },
      {
        id: "finish",
        time: durationSec,
        kind: "finish",
        title: "Arrival",
        description: `Covered ${(distM / 1000).toFixed(2).replace(/\.00$/, "")} km.`,
        position: distM,
      },
    ],
  }
}

export function buildRelativeMotionScenario(params: {
  scenario: "toward" | "away" | "pursuit" | "equal-speed" | "delayed-start"
  speedAKmph: number
  speedBKmph: number
  separationKm: number
  delayBHours?: number
  meetingTimeHours: number | null
}): MotionScenario {
  const vAMps = (params.speedAKmph * 5) / 18
  const vBMps = (params.speedBKmph * 5) / 18
  const sepM = params.separationKm * 1000
  const delaySec = (params.delayBHours ?? 0) * 3600

  let durSec = 7200
  if (params.meetingTimeHours !== null) {
    durSec =
      params.scenario === "delayed-start"
        ? Math.max(60, delaySec + params.meetingTimeHours * 3600)
        : Math.max(60, params.meetingTimeHours * 3600)
  }

  let segsA: MotionSegment[]
  let segsB: MotionSegment[]
  let domainM = Math.max(10_000, sepM)

  if (params.scenario === "toward") {
    segsA = [{ startTime: 0, endTime: durSec, startPosition: 0, velocity: vAMps }]
    segsB = [{ startTime: 0, endTime: durSec, startPosition: sepM, velocity: -vBMps }]
  } else if (params.scenario === "away") {
    segsA = [{ startTime: 0, endTime: durSec, startPosition: sepM / 4, velocity: -vAMps }]
    segsB = [{ startTime: 0, endTime: durSec, startPosition: sepM + sepM / 4, velocity: vBMps }]
    domainM = Math.max(domainM, sepM + (vAMps + vBMps) * durSec + sepM / 2)
  } else if (params.scenario === "delayed-start") {
    segsA = [{ startTime: 0, endTime: durSec, startPosition: sepM, velocity: vAMps }]
    segsB = [
      { startTime: 0, endTime: delaySec, startPosition: 0, velocity: 0, label: "Waiting" },
      { startTime: delaySec, endTime: durSec, startPosition: 0, velocity: vBMps },
    ]
    domainM = Math.max(10_000, sepM + vAMps * durSec)
  } else {
    // pursuit or equal-speed: A at 0, B starts ahead at sepM
    segsA = [{ startTime: 0, endTime: durSec, startPosition: 0, velocity: vAMps }]
    segsB = [{ startTime: 0, endTime: durSec, startPosition: sepM, velocity: vBMps }]
    domainM = Math.max(10_000, sepM + vBMps * durSec, vAMps * durSec)
  }

  const events: MotionEvent[] = [
    {
      id: "start",
      time: 0,
      kind: "start",
      title: "Initial configuration",
      description: `Separation = ${params.separationKm} km.`,
    },
  ]
  if (params.scenario === "delayed-start" && delaySec > 0) {
    events.push({
      id: "delay-end",
      time: delaySec,
      kind: "rest_end",
      title: "Vehicle B departs",
      description: `Vehicle A lead = ${(params.separationKm + (params.speedAKmph * (params.delayBHours ?? 0))).toFixed(1)} km.`,
    })
  }
  if (params.meetingTimeHours !== null) {
    const tMeetSec =
      params.scenario === "delayed-start"
        ? delaySec + params.meetingTimeHours * 3600
        : params.meetingTimeHours * 3600
    events.push({
      id: "meeting",
      time: tMeetSec,
      kind: params.scenario === "pursuit" || params.scenario === "delayed-start" ? "overtake" : "meeting",
      title: "Intersection / Meeting",
      description: `Objects meet after ${params.meetingTimeHours.toFixed(2).replace(/\.?0+$/, "")} h.`,
    })
  }

  return {
    id: `relative-${params.scenario}`,
    kind: "relative",
    title: "Collinear Relative Motion",
    subtitle: `${params.speedAKmph} km/h & ${params.speedBKmph} km/h`,
    duration: durSec,
    distanceUnit: "km",
    timeUnit: "h",
    speedUnit: "kmph",
    domainLengthMeters: domainM,
    entities: [
      {
        id: "vehicle-a",
        label: `A (${params.speedAKmph} km/h)`,
        role: "primary",
        length: 0,
        direction: params.scenario === "away" ? -1 : 1,
        segments: segsA,
      },
      {
        id: "vehicle-b",
        label: `B (${params.speedBKmph} km/h)`,
        role: "secondary",
        length: 0,
        direction: params.scenario === "toward" ? -1 : 1,
        segments: segsB,
      },
    ],
    events,
  }
}

export function buildTrainCrossingScenario(params: {
  scenario: "pole" | "platform" | "two-trains-opposite" | "two-trains-same"
  lengthAM: number
  lengthBM: number
  speedAKmph: number
  speedBKmph: number
  crossingSeconds: number
}): MotionScenario {
  const vAMps = (params.speedAKmph * 5) / 18
  const vBMps = (params.speedBKmph * 5) / 18
  const durSec = Math.max(1, params.crossingSeconds)

  if (params.scenario === "pole" || params.scenario === "platform") {
    const obsLen = params.scenario === "pole" ? 0 : params.lengthBM
    const domain = obsLen + params.lengthAM * 2
    const events: MotionEvent[] = [
      {
        id: "first_contact",
        time: 0,
        kind: "first_contact",
        title: "Front aligns with obstacle",
        description: "Nose reaches entry edge.",
        position: 0,
      },
      {
        id: "rear_clear",
        time: durSec,
        kind: "rear_clear",
        title: "Rear clears far edge",
        description: `Nose displaced ${params.lengthAM + obsLen} m; rear clears ${obsLen} m.`,
        position: params.lengthAM + obsLen,
      },
    ]

    return {
      id: `train-${params.scenario}`,
      kind: "train",
      title: params.scenario === "pole" ? "Train Passing Point Pole" : "Train Crossing Platform",
      subtitle: `${params.lengthAM} m train at ${params.speedAKmph} km/h`,
      duration: durSec,
      distanceUnit: "m",
      timeUnit: "s",
      speedUnit: "kmph",
      domainLengthMeters: Math.max(300, domain),
      entities: [
        {
          id: "train-a",
          label: `Train A (${params.lengthAM} m)`,
          role: "primary",
          length: params.lengthAM,
          direction: 1,
          segments: [
            {
              startTime: 0,
              endTime: durSec,
              startPosition: 0,
              velocity: vAMps,
            },
          ],
        },
        {
          id: "obstacle",
          label: params.scenario === "pole" ? "Signal Pole" : `Platform (${obsLen} m)`,
          role: "obstacle",
          length: obsLen,
          direction: 1,
          segments: [
            {
              startTime: 0,
              endTime: durSec,
              startPosition: obsLen,
              velocity: 0,
            },
          ],
        },
      ],
      events,
    }
  }

  if (params.scenario === "two-trains-opposite") {
    const domain = params.lengthAM + params.lengthBM + 100
    return {
      id: "train-opposite",
      kind: "train",
      title: "Two Trains — Opposite Directions",
      subtitle: `${params.lengthAM} m & ${params.lengthBM} m passing`,
      duration: durSec,
      distanceUnit: "m",
      timeUnit: "s",
      speedUnit: "kmph",
      domainLengthMeters: domain,
      entities: [
        {
          id: "train-a",
          label: `Train A (${params.lengthAM} m, ${params.speedAKmph} km/h)`,
          role: "primary",
          length: params.lengthAM,
          direction: 1,
          segments: [
            {
              startTime: 0,
              endTime: durSec,
              startPosition: params.lengthAM,
              velocity: vAMps,
            },
          ],
        },
        {
          id: "train-b",
          label: `Train B (${params.lengthBM} m, ${params.speedBKmph} km/h)`,
          role: "secondary",
          length: params.lengthBM,
          direction: -1,
          segments: [
            {
              startTime: 0,
              endTime: durSec,
              startPosition: params.lengthAM,
              velocity: -vBMps,
            },
          ],
        },
      ],
      events: [
        {
          id: "first_contact",
          time: 0,
          kind: "first_contact",
          title: "Nose-to-nose contact",
          description: "Timing begins as fronts align.",
        },
        {
          id: "rear_clear",
          time: durSec,
          kind: "rear_clear",
          title: "Tails clear completely",
          description: `Combined length ${params.lengthAM + params.lengthBM} m cleared.`,
        },
      ],
    }
  }

  // two-trains-same
  const fasterIsA = vAMps >= vBMps
  const startA = fasterIsA ? params.lengthBM : params.lengthAM + params.lengthBM
  const startB = fasterIsA ? params.lengthBM : params.lengthBM
  const domain = Math.max(
    params.lengthAM + params.lengthBM,
    startA + vAMps * durSec,
    startB + vBMps * durSec,
  )
  return {
    id: "train-same",
    kind: "train",
    title: "Two Trains — Same-Direction Overtake",
    subtitle: `${params.lengthAM} m & ${params.lengthBM} m same heading`,
    duration: durSec,
    distanceUnit: "m",
    timeUnit: "s",
    speedUnit: "kmph",
    domainLengthMeters: domain,
    entities: [
      {
        id: "train-a",
        label: `Train A (${params.lengthAM} m, ${params.speedAKmph} km/h)`,
        role: "primary",
        length: params.lengthAM,
        direction: 1,
        segments: [
          {
            startTime: 0,
            endTime: durSec,
            startPosition: startA,
            velocity: vAMps,
          },
        ],
      },
      {
        id: "train-b",
        label: `Train B (${params.lengthBM} m, ${params.speedBKmph} km/h)`,
        role: "secondary",
        length: params.lengthBM,
        direction: 1,
        segments: [
          {
            startTime: 0,
            endTime: durSec,
            startPosition: startB,
            velocity: vBMps,
          },
        ],
      },
    ],
    events: [
      {
        id: "first_contact",
        time: 0,
        kind: "first_contact",
        title: "Nose reaches rear car",
        description: "Overtake timing starts.",
      },
      {
        id: "rear_clear",
        time: durSec,
        kind: "rear_clear",
        title: "Overtake cleared",
        description: "Overtaking rear clears leading nose.",
      },
    ],
  }
}

export function buildBoatStreamScenario(params: {
  boatSpeedKmph: number
  streamSpeedKmph: number
  distanceKm: number
  direction: "downstream" | "upstream"
}): MotionScenario {
  const groundKmph =
    params.direction === "downstream"
      ? params.boatSpeedKmph + params.streamSpeedKmph
      : params.boatSpeedKmph - params.streamSpeedKmph
  const distM = params.distanceKm * 1000
  const effectiveMps = (groundKmph * 5) / 18
  const durSec = effectiveMps > 0 ? distM / effectiveMps : 3600
  const velocityMps = params.direction === "downstream" ? Math.max(0, effectiveMps) : Math.max(0, effectiveMps)

  return {
    id: `boat-${params.direction}`,
    kind: "boat-stream",
    title:
      params.direction === "downstream"
        ? "Boat Travelling Downstream"
        : "Boat Travelling Upstream",
    subtitle: `Still water ${params.boatSpeedKmph} km/h · Stream ${params.streamSpeedKmph} km/h`,
    duration: Math.max(60, durSec),
    distanceUnit: "km",
    timeUnit: "h",
    speedUnit: "kmph",
    domainLengthMeters: Math.max(1000, distM),
    entities: [
      {
        id: "boat",
        label: `Boat (${groundKmph} km/h net)`,
        role: "primary",
        length: 0,
        direction: 1,
        segments: [
          {
            startTime: 0,
            endTime: Math.max(60, durSec),
            startPosition: 0,
            velocity: velocityMps,
          },
        ],
      },
    ],
    events: [
      {
        id: "start",
        time: 0,
        kind: "start",
        title: "Depart jetty",
        description: `Effective speed = ${groundKmph} km/h.`,
      },
      ...(effectiveMps > 0
        ? [
            {
              id: "finish",
              time: durSec,
              kind: "finish" as const,
              title: "Reach destination",
              description: `${params.distanceKm} km completed in ${(durSec / 3600).toFixed(2).replace(/\.?0+$/, "")} h.`,
            },
          ]
        : []),
    ],
  }
}

export function buildRaceScenario(params: {
  raceLengthM: number
  speedAMps: number
  speedBMps: number
  headStartAM: number
  headStartBM: number
}): MotionScenario {
  const tA = (params.raceLengthM - params.headStartAM) / Math.max(0.01, params.speedAMps)
  const tB = (params.raceLengthM - params.headStartBM) / Math.max(0.01, params.speedBMps)
  const durSec = Math.max(1, Math.min(tA, tB))

  return {
    id: "linear-race",
    kind: "race",
    title: `${params.raceLengthM} m Linear Race`,
    subtitle: `A (${params.speedAMps} m/s) vs B (${params.speedBMps} m/s)`,
    duration: durSec,
    distanceUnit: "m",
    timeUnit: "s",
    speedUnit: "mps",
    domainLengthMeters: params.raceLengthM,
    entities: [
      {
        id: "runner-a",
        label: `Runner A (${params.speedAMps} m/s)`,
        role: "primary",
        length: 0,
        direction: 1,
        segments: [
          {
            startTime: 0,
            endTime: Math.min(durSec, tA),
            startPosition: params.headStartAM,
            velocity: params.speedAMps,
          },
        ],
      },
      {
        id: "runner-b",
        label: `Runner B (${params.speedBMps} m/s)`,
        role: "secondary",
        length: 0,
        direction: 1,
        segments: [
          {
            startTime: 0,
            endTime: Math.min(durSec, tB),
            startPosition: params.headStartBM,
            velocity: params.speedBMps,
          },
        ],
      },
    ],
    events: [
      {
        id: "start",
        time: 0,
        kind: "start",
        title: "Race start",
        description: `Starting positions: A at ${params.headStartAM} m, B at ${params.headStartBM} m.`,
      },
      {
        id: "finish",
        time: durSec,
        kind: "finish",
        title: tA < tB ? "Runner A crosses finish" : tB < tA ? "Runner B crosses finish" : "Tie finish",
        description: `Winner completes ${params.raceLengthM} m in ${durSec.toFixed(2).replace(/\.?0+$/, "")} s.`,
      },
    ],
  }
}

export function buildCircularTrackScenario(params: {
  circumferenceM: number
  speedAMps: number
  speedBMps: number
  direction: "same" | "opposite"
  startAM: number
  startBM: number
  firstMeetingSeconds: number | null
}): MotionScenario {
  const vB = params.direction === "same" ? params.speedBMps : -params.speedBMps
  const durSec = Math.max(
    10,
    params.firstMeetingSeconds ?? Math.max(params.circumferenceM / Math.max(0.5, params.speedAMps), 60),
  )

  return {
    id: `circular-${params.direction}`,
    kind: "circular",
    title: "Circular Track Simulator",
    subtitle: `${params.circumferenceM} m circumference · ${params.direction === "same" ? "Same direction" : "Opposite directions"}`,
    duration: durSec,
    distanceUnit: "m",
    timeUnit: "s",
    speedUnit: "mps",
    domainLengthMeters: params.circumferenceM,
    circumferenceMeters: params.circumferenceM,
    entities: [
      {
        id: "runner-a",
        label: `Runner A (+${params.speedAMps} m/s)`,
        role: "primary",
        length: 0,
        direction: 1,
        segments: [
          {
            startTime: 0,
            endTime: durSec,
            startPosition: params.startAM,
            velocity: params.speedAMps,
          },
        ],
      },
      {
        id: "runner-b",
        label: `Runner B (${vB >= 0 ? `+${vB}` : vB} m/s)`,
        role: "secondary",
        length: 0,
        direction: params.direction === "same" ? 1 : -1,
        segments: [
          {
            startTime: 0,
            endTime: durSec,
            startPosition: params.startBM,
            velocity: vB,
          },
        ],
      },
    ],
    events: [
      {
        id: "start",
        time: 0,
        kind: "start",
        title: "Start",
        description: `Offsets: A=${params.startAM} m, B=${params.startBM} m.`,
      },
      ...(params.firstMeetingSeconds !== null && params.firstMeetingSeconds > 0
        ? [
            {
              id: "meeting",
              time: params.firstMeetingSeconds,
              kind: "meeting" as const,
              title: "First positive meeting",
              description: `Runners coincide at t = ${params.firstMeetingSeconds.toFixed(2).replace(/\.?0+$/, "")} s.`,
            },
          ]
        : []),
    ],
  }
}

export function buildMixedJourneyScenario(params: {
  legs: readonly {
    label: string
    kind: "travel" | "rest"
    distanceM: number
    speedMps: number
    durationSec: number
  }[]
}): MotionScenario {
  const segments: MotionSegment[] = []
  const events: MotionEvent[] = []
  let tCursor = 0
  let posCursor = 0

  for (let i = 0; i < params.legs.length; i += 1) {
    const leg = params.legs[i]!
    const endT = tCursor + leg.durationSec
    segments.push({
      startTime: tCursor,
      endTime: endT,
      startPosition: posCursor,
      velocity: leg.kind === "rest" ? 0 : leg.speedMps,
      label: leg.label,
    })
    if (leg.kind === "rest") {
      events.push({
        id: `rest-${i}`,
        time: tCursor,
        kind: "rest_start",
        title: "Rest begins",
        description: leg.label,
        position: posCursor,
      })
    }
    posCursor += leg.kind === "rest" ? 0 : leg.distanceM
    tCursor = endT
  }

  return {
    id: "mixed-journey",
    kind: "mixed",
    title: "Multi-Stage Journey Timeline",
    subtitle: `${params.legs.length} segments`,
    duration: Math.max(1, tCursor),
    distanceUnit: "km",
    timeUnit: "h",
    speedUnit: "kmph",
    domainLengthMeters: Math.max(1000, posCursor),
    entities: [
      {
        id: "traveler",
        label: "Journey Vehicle",
        role: "primary",
        length: 0,
        direction: 1,
        segments,
      },
    ],
    events,
  }
}

export function buildMotionChartSeries(
  mode: MotionChartMode,
  params: { speedKmph?: number; durationHours?: number; distanceKm?: number; speedBKmph?: number; separationKm?: number },
): {
  title: string
  xLabel: string
  yLabel: string
  points: readonly { x: number; label: string; yPrimary: number; ySecondary?: number }[]
} {
  const speed = Math.max(1, params.speedKmph ?? 60)
  const duration = Math.max(0.5, params.durationHours ?? 4)
  const distance = Math.max(10, params.distanceKm ?? 120)
  const speedB = Math.max(1, params.speedBKmph ?? 40)
  const sep = Math.max(10, params.separationKm ?? 180)

  if (mode === "distance-time") {
    const pts = Array.from({ length: 9 }, (_, i) => {
      const t = (duration * i) / 8
      return {
        x: Number(t.toFixed(2)),
        label: `${t.toFixed(1)} h`,
        yPrimary: Number((speed * t).toFixed(2)),
      }
    })
    return {
      title: `Distance vs. Time (slope = ${speed} km/h)`,
      xLabel: "Time (h)",
      yLabel: "Distance (km)",
      points: pts,
    }
  }

  if (mode === "position-time") {
    const pts = Array.from({ length: 9 }, (_, i) => {
      const t = (duration * i) / 8
      return {
        x: Number(t.toFixed(2)),
        label: `${t.toFixed(1)} h`,
        yPrimary: Number((speed * t).toFixed(2)),
        ySecondary: Number(Math.max(0, sep - speedB * t).toFixed(2)),
      }
    })
    return {
      title: "Position vs. Time (Opposite Motion)",
      xLabel: "Time (h)",
      yLabel: "Position (km)",
      points: pts,
    }
  }

  if (mode === "speed-time") {
    const pts = Array.from({ length: 9 }, (_, i) => {
      const t = (duration * i) / 8
      return {
        x: Number(t.toFixed(2)),
        label: `${t.toFixed(1)} h`,
        yPrimary: speed,
      }
    })
    return {
      title: `Speed vs. Time (area = ${(speed * duration).toFixed(1)} km)`,
      xLabel: "Time (h)",
      yLabel: "Speed (km/h)",
      points: pts,
    }
  }

  if (mode === "speed-vs-duration") {
    // Never plot division by zero: domain starts at positive speed 20 km/h
    const speeds = [20, 30, 40, 50, 60, 80, 100, 120]
    return {
      title: `Speed vs. Travel Time (Fixed ${distance} km)`,
      xLabel: "Speed (km/h)",
      yLabel: "Travel Time (h)",
      points: speeds.map((v) => ({
        x: v,
        label: `${v} km/h`,
        yPrimary: Number((distance / v).toFixed(2)),
      })),
    }
  }

  if (mode === "separation-time") {
    const meetT = sep / (speed + speedB)
    const maxT = meetT * 1.25
    const pts = Array.from({ length: 9 }, (_, i) => {
      const t = (maxT * i) / 8
      const rem = Math.abs(sep - (speed + speedB) * t)
      return {
        x: Number(t.toFixed(2)),
        label: `${t.toFixed(2)} h`,
        yPrimary: Number(rem.toFixed(2)),
      }
    })
    return {
      title: "Relative Separation vs. Time",
      xLabel: "Time (h)",
      yLabel: "Separation (km)",
      points: pts,
    }
  }

  // average-comparison: harmonic vs arithmetic as speedB varies
  const speeds = [20, 30, 40, 60, 80, 100, 120]
  return {
    title: `Equal-Distance Harmonic Mean vs. Arithmetic Mean (a = ${speed} km/h)`,
    xLabel: "Second speed b (km/h)",
    yLabel: "Average Speed (km/h)",
    points: speeds.map((b) => ({
      x: b,
      label: `${b} km/h`,
      yPrimary: Number(((2 * speed * b) / (speed + b)).toFixed(2)),
      ySecondary: Number(((speed + b) / 2).toFixed(2)),
    })),
  }
}
