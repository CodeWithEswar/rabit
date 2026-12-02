"use client"

import { PlaygroundSelect } from "../playground-select"

import { Button, Switch } from "@rabit/ui"
import { useEffect, useRef, useState } from "react"
import { PortalScene, RabitHead } from "@/components/landing/mascot"
import { MotionExamples } from "./examples"
import { rabitMotion, type RabitBehavior } from "@/lib/landing/motion"

export function MotionPlayground() {
  const [behavior, setBehavior] = useState<RabitBehavior>("Peek")
  const [sequence, setSequence] = useState(0)
  const [play, setPlay] = useState(false)
  const [speed, setSpeed] = useState("1")
  const [theme, setTheme] = useState("dark")
  const [width, setWidth] = useState("640")
  const [reduced, setReduced] = useState(false)
  const stage = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const animations = stage.current?.getAnimations({ subtree: true }) ?? []
    for (const animation of animations) {
      animation.updatePlaybackRate(Number(speed))
      if (!play) animation.pause()
      else if (animation.playState !== "finished") animation.play()
    }
  }, [sequence, behavior, speed, play, reduced])

  function replay() {
    setSequence((value) => value + 1)
    setPlay(true)
  }

  return (
    <div className="rabit-home landing dev-workspace">
      <div className="dev-control-panel motion-playground-controls">
        <div className="dev-motion-fields">
          <PlaygroundSelect
            label="Motion behavior"
            value={behavior}
            onValueChange={(value) => {
              setBehavior(value as RabitBehavior)
              replay()
            }}
            options={rabitMotion.behaviors.map((value) => ({
              value,
              label: value,
            }))}
          />
          <PlaygroundSelect
            label="Playback speed"
            value={speed}
            onValueChange={setSpeed}
            options={["0.5", "1", "2"].map((value) => ({
              value,
              label: `${value}×`,
            }))}
          />
          <PlaygroundSelect
            label="Stage palette"
            value={theme}
            onValueChange={setTheme}
            options={[
              { value: "dark", label: "Dark stage" },
              { value: "light", label: "Light stage" },
            ]}
          />
          <PlaygroundSelect
            label="Stage width"
            value={width}
            onValueChange={setWidth}
            options={[
              { value: "640", label: "640px" },
              { value: "390", label: "390px" },
              { value: "320", label: "320px" },
            ]}
          />
        </div>
        <div className="dev-motion-actions landing-actions">
          <Button onClick={() => setPlay(true)} disabled={reduced}>
            Play
          </Button>
          <Button
            variant="secondary"
            onClick={() => setPlay(false)}
            disabled={reduced}
          >
            Pause
          </Button>
          <Button variant="secondary" onClick={replay} disabled={reduced}>
            Replay
          </Button>
          <label className="landing-actions">
            <Switch checked={reduced} onCheckedChange={setReduced} /> Reduced
            motion
          </label>
        </div>
      </div>
      <div
        ref={stage}
        key={sequence}
        className="motion-playground-stage"
        data-theme-scope=""
        data-theme={theme}
        data-behavior={behavior}
        data-playground-motion={reduced ? undefined : "enabled"}
        style={{ maxWidth: `${width}px` }}
      >
        {behavior === "Hop" || behavior === "Focus" ? (
          <RabitHead
            size={160}
            className={
              behavior === "Focus"
                ? "landing-mascot-focus"
                : "motion-playground-hop"
            }
          />
        ) : (
          <PortalScene final={behavior === "Portal"} />
        )}
      </div>
      <h2>Motion timings</h2>
      <dl className="landing-metrics">
        {Object.entries(rabitMotion.duration).map(([role, seconds]) => (
          <div key={role}>
            <dt>{role}</dt>
            <dd>{Math.round(seconds * 1_000)} ms</dd>
          </div>
        ))}
      </dl>
      <details>
        <summary>SVG layers</summary>
        <p className="landing-mono">
          head · left-ear · right-ear · eyes · nose · portal clip · guide grid
        </p>
      </details>
      <MotionExamples reduced={reduced} />
    </div>
  )
}
