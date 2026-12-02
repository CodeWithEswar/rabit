import type { IllustrationName } from "@/components/illustrations"
import { statusScenes } from "./status-scenes.generated"

export type StatusSceneName = `${keyof typeof statusScenes}`

export function StatusScene({
  name,
  code,
  animate,
}: {
  name: IllustrationName | StatusSceneName
  code?: string
  animate: boolean
}) {
  if (!Object.hasOwn(statusScenes, name)) return null
  const Drawing = statusScenes[name as keyof typeof statusScenes]
  return (
    <div
      className="rabit-status-scene"
      data-scene-motion={animate || undefined}
      data-scene={name}
    >
      {code && <span className="rabit-status-watermark">{code}</span>}
      <svg
        className="rabit-status-mesh"
        viewBox="0 0 240 80"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path d="M0 1h240M0 11h240M0 26h240M0 49h240M0 79h240M100 0 0 78M107 0 50 80M114 0 88 80M120 0v80m6-80 26 80m-19-80 57 80m-50-80 100 78" />
        <path
          className="rabit-status-mesh-trace"
          pathLength="1"
          d="M50 80l57-80h26l57 80"
        />
      </svg>
      <svg
        className="rabit-status-drawing"
        viewBox="15 30 210 170"
        aria-hidden="true"
      >
        <Drawing />
      </svg>
    </div>
  )
}
