"use client"

import { PlaygroundSelect } from "../playground-select"

import { Button, Switch } from "@rabit/ui"
import { useRef, useState } from "react"
import { ParticleCanvas } from "@/components/landing/particle-story/stage"
import type { ParticleOptions, ParticleReadout } from "@/lib/particles/engine"

const shapes = ["Rabit wordmark", "Discovery", "Knowledge vortex", "Lit mascot"]

export function ParticlePlayground({
  assets,
}: {
  assets: readonly [string, string]
}) {
  const [settings, setSettings] = useState<ParticleOptions>({
    progress: 0,
    reduced: false,
    pointer: true,
    adaptive: true,
  })
  const [viewport, setViewport] = useState("fluid")
  const [sample, setSample] = useState<ParticleReadout>()
  const lastSample = useRef(0)
  const progress = settings.progress ?? 0

  function track(frame: ParticleReadout) {
    const now = performance.now()
    if (frame.ready && !settings.reduced && now - lastSample.current < 650)
      return
    lastSample.current = now
    setSample(frame)
  }

  function range(
    label: string,
    key: "progress" | "yaw" | "pitch" | "depth" | "vortex",
    min: number,
    max: number,
    initial: number,
  ) {
    return (
      <label className="particle-range">
        <span>
          {label}
          <output>{(settings[key] ?? initial).toFixed(2)}</output>
        </span>
        <input
          type="range"
          name={key}
          min={min}
          max={max}
          step="0.01"
          value={settings[key] ?? initial}
          onChange={(event) =>
            setSettings({ ...settings, [key]: Number(event.target.value) })
          }
        />
      </label>
    )
  }

  return (
    <div className="particle-playground dev-workspace">
      <div className="particle-workbench">
        <aside className="dev-control-panel" aria-label="Particle controls">
          <PlaygroundSelect
            label="Shape"
            value={String(Math.round(progress))}
            onValueChange={(value) =>
              setSettings({ ...settings, progress: Number(value) })
            }
            options={shapes.map((label, index) => ({
              label,
              value: String(index),
            }))}
          />
          {range("Morph progress", "progress", 0, 3, 0)}
          <Button
            size="sm"
            onClick={() =>
              setSettings({
                ...settings,
                progress: 0,
                reduced: false,
                replay: (settings.replay ?? 0) + 1,
              })
            }
          >
            Replay opening
          </Button>
          {range("Depth of field", "depth", 0, 2, 1)}
          {range("Camera yaw", "yaw", -0.6, 0.6, 0)}
          {range("Camera pitch", "pitch", -0.35, 0.35, 0)}
          {range("Vortex rotation", "vortex", 0, 3, 1)}
          <PlaygroundSelect
            label="Viewport"
            value={viewport}
            onValueChange={setViewport}
            options={[
              { value: "fluid", label: "Fluid viewport" },
              { value: "390", label: "390px portrait" },
              { value: "768", label: "768px tablet" },
            ]}
          />
          <label>
            <Switch
              checked={settings.pointer}
              onCheckedChange={(pointer) =>
                setSettings({ ...settings, pointer })
              }
            />{" "}
            Pointer response
          </label>
          <label>
            <Switch
              checked={settings.adaptive}
              onCheckedChange={(adaptive) =>
                setSettings({ ...settings, adaptive })
              }
            />{" "}
            Adaptive quality
          </label>
          <label>
            <Switch
              checked={settings.reduced}
              onCheckedChange={(reduced) =>
                setSettings({ ...settings, reduced })
              }
            />{" "}
            Reduced motion
          </label>
        </aside>
        <div className="particle-preview">
          <div className="particle-preview-window" data-size={viewport}>
            <ParticleCanvas
              assets={assets}
              options={settings}
              onFrame={track}
            />
            {!sample?.ready && (
              <p className="particle-preview-message">Waiting for WebGL</p>
            )}
          </div>
          <dl className="particle-stats">
            <div>
              <dt>Active particles</dt>
              <dd data-testid="active-particles">
                {sample?.ready ? sample.active.toLocaleString("en-US") : "—"}
              </dd>
            </div>
            <div>
              <dt>Draw progress</dt>
              <dd data-testid="draw-progress">
                {sample?.ready ? sample.progress.toFixed(2) : "—"}
              </dd>
            </div>
            <div>
              <dt>Frame interval</dt>
              <dd>
                {sample?.frameMs && !settings.reduced
                  ? `${sample.frameMs.toFixed(1)} ms`
                  : "—"}
              </dd>
            </div>
            <div>
              <dt>Frame rate</dt>
              <dd>
                {sample?.frameMs && !settings.reduced
                  ? `${(1000 / sample.frameMs).toFixed(1)} fps`
                  : "—"}
              </dd>
            </div>
          </dl>
        </div>
      </div>
    </div>
  )
}
