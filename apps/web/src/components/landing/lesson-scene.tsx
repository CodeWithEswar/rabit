import { binarySearchFrames, sortedValues } from "@/lib/landing/examples"
import { RabitHead } from "./mascot"

type Scene = "discover" | "author" | "understand" | "practice" | "build"

const descriptions: Record<Scene, string> = {
  discover: "Rabit explores the Getting started and Content authoring guides.",
  author: "Rabit follows MDX source into a code block and a diagram.",
  understand:
    "Rabit reads the midpoint comparison and its left and right branches.",
  practice:
    "Rabit compares 42 with the midpoint of the sorted array, 24, then keeps the right half.",
  build:
    "Rabit follows a request from the client through the gateway to the service. The cache hit avoids the database lookup.",
}

function ScenePath({ d }: { d: string }) {
  return (
    <>
      <path className="home-scene-line" d={d} />
      <path className="home-scene-trace" d={d} pathLength="1" />
    </>
  )
}

function SceneNode({
  x,
  y,
  label,
  active = false,
  width = 118,
}: {
  x: number
  y: number
  label: string
  active?: boolean
  width?: number
}) {
  return (
    <g transform={`translate(${x} ${y})`} data-scene-node={active || undefined}>
      <rect className="home-scene-node" width={width} height={38} rx={6} />
      <text x={width / 2} y={19} dominantBaseline="central" textAnchor="middle">
        {label}
      </text>
    </g>
  )
}

function SceneRabit({
  x,
  y,
  size = 1,
  lens = false,
}: {
  x: number
  y: number
  size?: number
  lens?: boolean
}) {
  return (
    <g transform={`translate(${x} ${y}) scale(${size})`}>
      <g className="home-scene-actor">
        <ellipse
          className="home-scene-shadow"
          cx={47}
          cy={122}
          rx={40}
          ry={5}
        />
        <g className="home-scene-mascot">
          <circle className="home-scene-fur" cx={18} cy={105} r={10} />
          <path
            className="home-scene-fur"
            d="M26 90C18 100 20 116 30 120h37c11 0 15-8 10-14l-8-15Z"
          />
          <path className="home-scene-detail" d="M42 119c-6-4-5-12 1-15" />
          <svg x={0} y={0} width={98} height={98} viewBox="0 0 98 98">
            <RabitHead size={98} />
          </svg>
          <g className="home-scene-paw">
            <path
              className="home-scene-fur"
              d="M57 99q8 3 18-3 8-4 8-11 7-5 9 3 0 12-15 20-11 5-19 1"
            />
            {lens && (
              <g className="home-scene-lens">
                <path d="m90 91 11-13" />
                <circle cx={110} cy={66} r={15} />
                <path d="M104 59q5-5 10-2" />
              </g>
            )}
          </g>
        </g>
      </g>
    </g>
  )
}

export function LessonScene({ kind }: { kind: Scene }) {
  const midpoint = binarySearchFrames(sortedValues, 42)[1]!.middle!
  const library = kind === "discover"
  const decision = kind === "understand"
  const graph = library || decision
  return (
    <svg
      className="home-lesson-scene"
      data-lesson={kind}
      viewBox="0 0 480 210"
      role="img"
      aria-label={descriptions[kind]}
    >
      <path
        className="home-scene-guides"
        d="M12 30V12h18m420 0h18v18m0 150v18h-18m-420 0H12v-18M12 161h456"
      />
      {graph && (
        <>
          <ScenePath d="M150 103H174M292 103h14V64h18m-18 39v39h18" />
          <SceneNode
            x={174}
            y={84}
            label={library ? "Rabit Docs" : "Compare"}
            active
          />
          <SceneNode
            x={324}
            y={45}
            width={142}
            label={library ? "Start here" : "Go left"}
          />
          <SceneNode
            x={324}
            y={123}
            width={142}
            label={library ? "Authoring" : "Go right"}
          />
          <SceneRabit x={40} y={39} lens={library} />
        </>
      )}
      {kind === "author" && (
        <>
          <rect
            className="home-scene-node"
            x={166}
            y={36}
            width={146}
            height={134}
            rx={8}
          />
          <path className="home-scene-line" d="M166 69h146" />
          <ScenePath d="M189 125h76m-76 15h99" />
          <text x={183} y={57}>
            index.mdx
          </text>
          <text x={189} y={106} className="home-scene-code">
            &#96;&#96;&#96;ts
          </text>
          <ScenePath d="M312 87h22m-22 53h22" />
          <SceneNode x={334} y={68} label="Code block" width={126} active />
          <SceneNode x={334} y={121} label="Diagram" width={126} />
          <SceneRabit x={46} y={36} />
        </>
      )}
      {kind === "practice" && (
        <>
          <ScenePath d="M239 102v24m0 43h207" />
          <SceneRabit x={194} y={15} size={0.74} />
          {sortedValues.map((value, index) => (
            <SceneNode
              key={value}
              x={40 + index * 45}
              y={126}
              label={String(value)}
              width={38}
              active={index === midpoint}
            />
          ))}
          <text x={280} y={187}>
            Keep the right half
          </text>
        </>
      )}
      {kind === "build" && (
        <>
          <ScenePath d="M99 123h20m86 0h20m86 0h20" />
          <circle className="home-scene-packet" cx={341} cy={123} r={3.5} />
          <path
            className="home-scene-line"
            d="M381 142v9"
            strokeDasharray="2 2"
          />
          <SceneNode x={13} y={104} width={86} label="Client" />
          <SceneNode x={119} y={104} width={86} label="Gateway" />
          <SceneNode x={225} y={104} width={86} label="Service" active />
          <SceneNode x={331} y={104} width={100} label="Cache" />
          <SceneNode x={331} y={151} width={100} label="Database" />
          <SceneRabit x={239} y={10} size={0.72} />
        </>
      )}
    </svg>
  )
}
