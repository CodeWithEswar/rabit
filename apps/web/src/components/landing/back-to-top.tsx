"use client"

import { Button } from "@rabit/ui"
import { Icon } from "@rabit/ui/icons"
import { useState } from "react"
import { RabitAnchorLink } from "@/components/rabit-anchor-link"
import { useRabitReducedMotion } from "@/lib/landing/reduced-motion"
import { RunningRabit } from "./mascot"

export function BackToTop() {
  const reduced = useRabitReducedMotion()
  const [running, setRunning] = useState(false)

  return (
    <>
      <Button asChild variant="secondary" className="home-back-to-top">
        <RabitAnchorLink
          href="#rabit"
          aria-label="Back to top"
          title="Back to top"
          focusTarget
          onNavigate={() => setRunning(!reduced)}
        >
          <RunningRabit />
          <Icon name="chevron" size={12} className="home-back-to-top-arrow" />
        </RabitAnchorLink>
      </Button>
      {running && (
        <span
          className="home-return-runner"
          aria-hidden="true"
          onAnimationEnd={(event) => {
            if (event.target === event.currentTarget) setRunning(false)
          }}
        >
          <RunningRabit />
        </span>
      )}
    </>
  )
}
