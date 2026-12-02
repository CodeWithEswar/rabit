"use client"

import { useAnimate } from "motion/react"
import { useEffect, useId } from "react"
import { rabitMotion } from "@/lib/landing/motion"

// The face and ears are the original get-started.svg paths, grouped for motion.
export function RabitHead({
  size = 72,
  className,
}: {
  size?: number
  className?: string
}) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="-74 -83 120 120"
      aria-hidden="true"
    >
      <g
        fill="var(--rabit-art-fur)"
        stroke="var(--rabit-art-outline)"
        strokeWidth="2.4"
        strokeLinejoin="round"
        strokeLinecap="round"
      >
        <path
          data-layer="left-ear"
          fill="var(--rabit-art-ear)"
          d="M-19-15c-16 0-39-14-47-28-7-12 3-18 13-14 16 6 33 21 41 33Z"
        />
        <g data-layer="right-ear">
          <path d="M-7-22c-13-7-32-27-37-42-4-12 3-18 12-13 14 7 28 29 39 52Z" />
          <path
            fill="none"
            stroke="var(--rabit-art-environment)"
            strokeWidth="2"
            d="M-30-67c9 8 20 23 26 33"
          />
        </g>
        <path
          data-layer="head"
          d="M-36 0c4-17 17-26 36-26 18 0 32 11 36 25 7 6 8 17 2 24-7 9-27 11-45 9-20-2-33-11-32-22 0-4 1-8 3-10"
        />
        <path
          fill="none"
          stroke="var(--rabit-art-ear)"
          strokeWidth="2.1"
          d="M-31 17q4 6 11 8"
        />
        <g data-layer="eyes" fill="var(--rabit-art-outline)" stroke="none">
          <ellipse cx="5" cy="3" rx="3.6" ry="5" />
          <ellipse cx="27" cy="5" rx="3.3" ry="4.7" />
        </g>
        <path
          data-layer="nose"
          fill="var(--rabit-art-outline)"
          stroke="none"
          d="M16 12q4-2 8 0 1 2-4 5-4-1-4-5"
        />
        <path
          fill="var(--rabit-art-outline)"
          strokeWidth="1.4"
          d="M16 16q5 3 11 0-3 9-7 7-3-1-4-7"
        />
      </g>
    </svg>
  )
}

export function RunningRabit() {
  const hindLeg = "M28 34c-2 3-4 7-9 10-3 1-3 5 0 5 8-1 12-5 16-11Z"
  const foreleg = "M41 34c5 1 8 5 15 7 4 1 4 5 0 5-7 0-12-2-18-6Z"

  return (
    <svg className="home-rabit-run" viewBox="0 0 72 54" aria-hidden="true">
      <path
        className="home-rabit-speed"
        d="M5 31h11M2 38h9"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <g
        stroke="var(--rabit-art-outline)"
        strokeWidth="1.6"
        strokeLinejoin="round"
      >
        <g fill="var(--rabit-art-accessory)">
          <path
            className="home-rabit-leg home-rabit-hind home-rabit-far"
            d={hindLeg}
          />
          <path
            className="home-rabit-leg home-rabit-fore home-rabit-far"
            d={foreleg}
          />
        </g>
        <circle cx="19" cy="30" r="5.3" fill="var(--rabit-art-ear)" />
        <path
          fill="var(--rabit-art-fur)"
          d="M21 33c1-6 12-10 22-10 8 0 13 5 10 11-4 7-17 10-27 7-4-1-6-4-5-8Z"
        />
        <g fill="var(--rabit-art-fur)">
          <path className="home-rabit-leg home-rabit-hind" d={hindLeg} />
          <path className="home-rabit-leg home-rabit-fore" d={foreleg} />
        </g>
        <svg x="27" y="1" width="44" height="44" viewBox="0 0 44 44">
          <RabitHead size={44} />
        </svg>
      </g>
    </svg>
  )
}

export function PortalScene({
  final = false,
  enter = false,
}: {
  final?: boolean
  enter?: boolean
}) {
  const id = useId()
  const grid = `${id}-grid`
  const clip = `${id}-clip`
  const [scene, animate] = useAnimate<SVGSVGElement>()
  useEffect(() => {
    if (!enter) return
    const animation = animate(
      ".landing-portal-travel",
      {
        transform: [
          "translateY(84px)",
          "translateY(84px)",
          "translateY(-12px)",
          "translateY(0px)",
        ],
        opacity: [0, 0, 1, 1],
      },
      {
        duration: rabitMotion.duration.portal,
        times: [0, 0.13, 0.68, 1],
        ease: rabitMotion.ease.standard,
      },
    )
    return () => animation.cancel()
  }, [animate, enter])
  return (
    <svg
      ref={scene}
      className="landing-portal-svg"
      viewBox="0 0 584 390"
      role="img"
      aria-labelledby={`${id}-title`}
    >
      <title id={`${id}-title`}>
        {final
          ? "Rabit approaches the learning portal"
          : "Rabit peeks out of a portal connected to code and algorithm nodes"}
      </title>
      <defs>
        <pattern id={grid} width="24" height="24" patternUnits="userSpaceOnUse">
          <path d="M24 0H0V24" fill="none" className="landing-svg-grid" />
        </pattern>
        <clipPath id={clip}>
          <path d="M112 14H462V263L404 316H162L112 269Z" />
        </clipPath>
      </defs>
      <path d="M20 16H564V374H20Z" fill={`url(#${grid})`} />
      <path
        className="landing-svg-guides"
        d="M20 70V16h58m428 0h58v54m0 252v52h-58m-428 0H20v-52M52 310h480M292 22v346"
      />
      <g className="landing-portal-rings">
        <path
          className="landing-svg-trace"
          pathLength="1"
          d="M165 217h-70v-56H50m369 56h68v-53h44M292 85V55h98"
        />
        <path
          className="landing-ring-outer"
          d="M165 149l61-61h132l61 61v109l-61 61H226l-61-61Z"
        />
        <path
          className="landing-ring-inner"
          d="M187 158l48-48h114l48 48v91l-48 48H235l-48-48Z"
        />
        <path
          className="landing-ring-outline"
          d="M165 203v-54l61-61h132l61 61v109l-61 61H226l-61-61z"
          pathLength="1"
        />
        <path
          className="landing-ring-axis"
          d="M204 169l40-39h96l40 39v70l-40 38h-96l-40-38Z"
        />
        <path
          className="landing-svg-guides"
          d="M156 200h24m224 0h25m-137-122v20m0 212v23"
        />
      </g>
      <g clipPath={`url(#${clip})`}>
        <g className={final ? "landing-portal-travel" : "landing-portal-peek"}>
          <svg x="184" y="111" width="240" height="216" viewBox="0 0 120 120">
            <RabitHead size={120} className="landing-scene-rabbit" />
          </svg>
        </g>
      </g>
      <path
        className="landing-portal-lip"
        d="M187 249l48 48h114l48-48v15l-44 43H231l-44-43Z"
      />
      <g className="landing-portal-label">
        <text x="39" y="42">
          RABIT / ENTRY POINT
        </text>
        <text x="404" y="351">
          LEARN. BUILD. EVOLVE.
        </text>
        <rect x="39" y="143" width="73" height="38" rx="5" />
        <text x="50" y="167">
          &lt;/&gt; CODE
        </text>
        <rect x="471" y="143" width="70" height="38" rx="5" />
        <path d="M484 163h13m10 0h14" />
        <circle cx="485" cy="163" r="3" />
        <circle cx="502" cy="163" r="4" />
        <circle cx="522" cy="163" r="3" />
        <circle cx="390" cy="55" r="3" />
      </g>
    </svg>
  )
}
