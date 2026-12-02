"use client"

import { BevelFrame, Button, SelectField } from "@rabit/ui"
import { LazyMotion, domAnimation, useInView } from "motion/react"
import * as m from "motion/react-m"
import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type RefObject,
} from "react"
import {
  binarySearchFrames,
  requestFlow,
  requestNodes,
  sortedValues,
  type RequestNode,
} from "@/lib/landing/examples"
import { rabitMotion } from "@/lib/landing/motion"
import { useRabitReducedMotion } from "@/lib/landing/reduced-motion"
import { RabitHead } from "./mascot"

function subscribeVisibility(listener: () => void) {
  document.addEventListener("visibilitychange", listener)
  return () => document.removeEventListener("visibilitychange", listener)
}

function usePlayback(
  region: RefObject<HTMLDivElement | null>,
  length: number,
  delay: number,
) {
  const inView = useInView(region, { amount: 0.16 })
  const visible = useSyncExternalStore(
    subscribeVisibility,
    () => !document.hidden,
    () => true,
  )
  const [step, setStep] = useState(0)
  const [playing, setPlaying] = useState(false)
  const running = playing && step < length - 1
  useEffect(() => {
    if (!running || !inView || !visible) return
    const next = setTimeout(() => setStep(step + 1), delay)
    return () => clearTimeout(next)
  }, [delay, inView, running, step, visible])
  const seek = (value: number) => {
    setPlaying(false)
    setStep(Math.max(0, Math.min(length - 1, value)))
  }
  const toggle = () => {
    if (step >= length - 1) setStep(0)
    setPlaying(!running)
  }
  return { step, seek, toggle, running }
}

export function AlgorithmLab() {
  const region = useRef<HTMLDivElement>(null)
  const [target, setTarget] = useState("42")
  const [speed, setSpeed] = useState("1")
  const frames = binarySearchFrames(sortedValues, Number(target))
  const clock = usePlayback(region, frames.length, 950 / Number(speed))
  const frame = frames[clock.step]!
  const reduced = useRabitReducedMotion()
  const value = frame.middle === null ? undefined : sortedValues[frame.middle]
  const explanation = {
    ready: "Start with the full sorted range.",
    higher: `${target} is greater than ${value}. Keep the right half.`,
    lower: `${target} is less than ${value}. Keep the left half.`,
    found: `Found ${target} at index ${frame.middle}.`,
    missing: `The search range is empty. ${target} is absent.`,
  }[frame.outcome]

  return (
    <BevelFrame
      ref={region}
      className="home-tech"
      aria-label="Binary search demonstration"
      data-landing-spotlight=""
      role="region"
    >
      <div className="home-tech-toolbar">
        <strong>Binary search</strong>
        <SelectField
          label="Target"
          value={target}
          onValueChange={(next) => {
            clock.seek(0)
            setTarget(next)
          }}
          options={[
            ...sortedValues.map((value) => ({
              value: String(value),
              label: String(value),
            })),
            { value: "26", label: "26 (absent)" },
          ]}
        />
      </div>
      <div className="home-array">
        <LazyMotion features={domAnimation}>
          <m.div
            aria-hidden="true"
            className="home-array-cursor"
            data-search-result={frame.outcome === "found" ? "found" : undefined}
            initial={false}
            animate={{
              opacity: frame.middle === null ? 0 : 1,
              x: `${(frame.middle ?? 0) * 100}%`,
              y: reduced ? 0 : [0, -8, 0],
            }}
            transition={
              reduced
                ? { duration: 0 }
                : {
                    x: rabitMotion.spring.responsive,
                    y: { duration: rabitMotion.duration.gesture },
                  }
            }
          >
            <RabitHead size={31} />
          </m.div>
        </LazyMotion>
        <ol aria-label="Sorted array">
          {sortedValues.map((value, index) => (
            <li
              key={value}
              data-cell={
                frame.middle === index
                  ? frame.outcome === "found"
                    ? "found"
                    : "current"
                  : index < frame.left || index > frame.right
                    ? "excluded"
                    : undefined
              }
              aria-current={frame.middle === index ? "step" : undefined}
            >
              {value}
              <small>{index}</small>
            </li>
          ))}
        </ol>
      </div>
      <dl className="home-demo-metrics">
        <div>
          <dt>Left</dt>
          <dd>{frame.left}</dd>
        </div>
        <div>
          <dt>Mid</dt>
          <dd>{frame.middle ?? "—"}</dd>
        </div>
        <div>
          <dt>Right</dt>
          <dd>{frame.right}</dd>
        </div>
        <div>
          <dt>Comparisons</dt>
          <dd>{frame.comparisons}</dd>
        </div>
        <div>
          <dt>Time</dt>
          <dd>O(log n)</dd>
        </div>
      </dl>
      <p className="home-tech-status" role="status">
        {explanation}
      </p>
      <div className="home-tech-toolbar home-tech-actions">
        <Button size="sm" onClick={clock.toggle}>
          {clock.running ? "Pause" : "Play"}
        </Button>
        <Button
          size="sm"
          variant="outline"
          disabled={!clock.step}
          onClick={() => clock.seek(clock.step - 1)}
        >
          Previous
        </Button>
        <Button
          size="sm"
          variant="outline"
          disabled={clock.step === frames.length - 1}
          onClick={() => clock.seek(clock.step + 1)}
        >
          Next
        </Button>
        <Button size="sm" variant="ghost" onClick={() => clock.seek(0)}>
          Reset
        </Button>
        <SelectField
          label="Playback speed"
          size="sm"
          value={speed}
          onValueChange={setSpeed}
          options={["0.5", "1", "2"].map((value) => ({
            value,
            label: `${value}×`,
          }))}
        />
      </div>
    </BevelFrame>
  )
}

const connectors = [
  ["client", "gateway", "M19 29H23"],
  ["gateway", "service", "M39 29H43"],
  ["service", "cache", "M59 29H63"],
  ["cache", "database", "M79 29H83"],
  ["database", "service", "M91 43v11H51V43"],
  ["cache", "service", "M71 43v6H54v-6"],
  ["service", "queue", "M51 43v25"],
] as const

export function ArchitectureDemo() {
  const region = useRef<HTMLDivElement>(null)
  const [cache, setCache] = useState("miss")
  const [inspect, setInspect] = useState<RequestNode>()
  const flow = requestFlow(cache === "hit")
  const clock = usePlayback(region, flow.length, 1100)
  const active = flow[clock.step]!
  const selected = inspect ?? active
  const reduced = useRabitReducedMotion()
  return (
    <BevelFrame
      ref={region}
      className="home-tech"
      role="region"
      aria-label="Request flow simulation"
    >
      <div className="home-tech-toolbar">
        <strong>Educational request flow</strong>
        <SelectField
          label="Cache behavior"
          value={cache}
          onValueChange={(value) => {
            clock.seek(0)
            setInspect(undefined)
            setCache(value)
          }}
          options={[
            { value: "miss", label: "Cache miss" },
            { value: "hit", label: "Cache hit" },
          ]}
        />
      </div>
      <div
        className="home-graph-overflow"
        data-native-scrollbar="compact"
        tabIndex={0}
        role="region"
        aria-label="Scrollable request architecture"
      >
        <div className="home-graph">
          <LazyMotion features={domAnimation}>
            <svg
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              {connectors.map(([from, to, path]) => (
                <g key={path}>
                  <path d={path} vectorEffect="non-scaling-stroke" />
                  {active === to && flow[clock.step - 1] === from && (
                    <m.path
                      d={path}
                      vectorEffect="non-scaling-stroke"
                      className="home-graph-active"
                      initial={reduced ? false : { pathLength: 0 }}
                      animate={{ pathLength: 1 }}
                      transition={{
                        duration: reduced ? 0 : rabitMotion.duration.gesture,
                      }}
                    />
                  )}
                </g>
              ))}
            </svg>
          </LazyMotion>
          {(Object.keys(requestNodes) as RequestNode[]).map((node) => (
            <button
              type="button"
              key={node}
              data-node={node}
              aria-pressed={selected === node}
              onClick={() => {
                clock.seek(clock.step)
                setInspect(node)
              }}
            >
              {requestNodes[node].title}
            </button>
          ))}
        </div>
      </div>
      <div className="home-tech-status home-inspect" role="status">
        <RabitHead size={36} />
        <div>
          <strong>{requestNodes[selected].title}</strong>
          <p>{requestNodes[selected].detail}</p>
        </div>
      </div>
      <div className="home-tech-toolbar home-tech-actions">
        <Button
          size="sm"
          onClick={() => {
            setInspect(undefined)
            clock.toggle()
          }}
        >
          {clock.running ? "Pause" : "Play flow"}
        </Button>
        <Button
          size="sm"
          variant="outline"
          disabled={clock.step === flow.length - 1}
          onClick={() => {
            setInspect(undefined)
            clock.seek(clock.step + 1)
          }}
        >
          Next node
        </Button>
        <Button
          size="sm"
          variant="ghost"
          onClick={() => {
            setInspect(undefined)
            clock.seek(0)
          }}
        >
          Reset
        </Button>
        <span className="home-kicker">
          {clock.step + 1} / {flow.length}
        </span>
      </div>
    </BevelFrame>
  )
}
