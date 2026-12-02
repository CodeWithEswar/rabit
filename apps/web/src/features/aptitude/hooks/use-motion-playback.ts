"use client"

import type { PlaybackSpeed } from "@rabit/algorithm-engine"
import {
  evaluateMotionAtTime,
  type EvaluatedMotionSnapshot,
  type MotionScenario,
} from "@rabit/aptitude-engine"
import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { useMediaQueryMatch } from "./use-client-media-storage"

export interface MotionPlaybackHandle {
  status: "ready" | "running" | "paused" | "completed"
  elapsedSeconds: number
  duration: number
  currentStep: number
  totalSteps: number
  speed: PlaybackSpeed
  snapshot: EvaluatedMotionSnapshot
  reducedMotion: boolean
  play: () => void
  pause: () => void
  togglePlayPause: () => void
  restart: () => void
  stepBackward: () => void
  stepForward: () => void
  seekStep: (stepIndex: number) => void
  seekTime: (seconds: number) => void
  setSpeed: (speed: PlaybackSpeed) => void
}

const DEFAULT_STEPS = 100

/**
 * Authoritative continuous-time motion playback controller backed by
 * @rabit/algorithm-engine's shared `PlaybackSpeed` scale and event-driven reconstruction.
 * Never accumulates incremental pixel deltas and pauses when document becomes hidden.
 */
export function useMotionPlayback(
  scenario: MotionScenario,
  options?: {
    initialSpeed?: PlaybackSpeed
    steps?: number
    autoResetKey?: string
  },
): MotionPlaybackHandle {
  const totalSteps = Math.max(10, options?.steps ?? DEFAULT_STEPS)
  const duration = Math.max(0.1, scenario.duration)

  const [status, setStatus] = useState<
    "ready" | "running" | "paused" | "completed"
  >("ready")
  const [rawElapsedSeconds, setElapsedSeconds] = useState(0)
  const [speed, setSpeed] = useState<PlaybackSpeed>(options?.initialSpeed ?? 1)
  const reducedMotion = useMediaQueryMatch("(prefers-reduced-motion: reduce)")
  const elapsedSeconds = Math.min(duration, Math.max(0, rawElapsedSeconds))

  const rafRef = useRef<number | null>(null)
  const lastTsRef = useRef<number | null>(null)

  // Pause simulation cleanly whenever document loses visibility
  useEffect(() => {
    const onVisibility = () => {
      if (document.hidden && status === "running") {
        setStatus("paused")
      }
    }
    document.addEventListener("visibilitychange", onVisibility)
    return () => document.removeEventListener("visibilitychange", onVisibility)
  }, [status])

  // Animation loop advances physical clock scaled so real-time visual preview feels crisp
  useEffect(() => {
    if (status !== "running") {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current)
      rafRef.current = null
      lastTsRef.current = null
      return
    }

    // Map full scenario duration into ~6 real seconds at 1x speed cleanly
    const simSecondsPerRealSecond = (duration / (reducedMotion ? 2 : 6)) * speed

    const tick = (now: number) => {
      if (lastTsRef.current === null) {
        lastTsRef.current = now
      }
      const dtReal = Math.min(0.1, (now - lastTsRef.current) / 1000)
      lastTsRef.current = now

      setElapsedSeconds((prev) => {
        const next = prev + dtReal * simSecondsPerRealSecond
        if (next >= duration) {
          setStatus("completed")
          return duration
        }
        return next
      })
      rafRef.current = requestAnimationFrame(tick)
    }

    rafRef.current = requestAnimationFrame(tick)
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current)
      rafRef.current = null
      lastTsRef.current = null
    }
  }, [status, duration, speed, reducedMotion])

  const play = useCallback(() => {
    setElapsedSeconds((prev) => (prev >= duration ? 0 : prev))
    setStatus("running")
  }, [duration])

  const pause = useCallback(() => {
    setStatus((prev) => (prev === "running" ? "paused" : prev))
  }, [])

  const togglePlayPause = useCallback(() => {
    if (status === "running") {
      pause()
    } else {
      play()
    }
  }, [status, play, pause])

  const restart = useCallback(() => {
    setElapsedSeconds(0)
    setStatus("ready")
  }, [])

  const seekTime = useCallback(
    (sec: number) => {
      const clamped = Math.max(0, Math.min(duration, sec))
      setElapsedSeconds(clamped)
      setStatus(
        clamped >= duration ? "completed" : clamped <= 0 ? "ready" : "paused",
      )
    },
    [duration],
  )

  const maxStepIndex = Math.max(1, totalSteps - 1)

  const seekStep = useCallback(
    (stepIndex: number) => {
      const clampedStep = Math.max(0, Math.min(maxStepIndex, stepIndex))
      const sec = (clampedStep / maxStepIndex) * duration
      seekTime(sec)
    },
    [maxStepIndex, duration, seekTime],
  )

  const stepForward = useCallback(() => {
    const sorted = [...scenario.events].sort((a, b) => a.time - b.time)
    const nextEv = sorted.find(
      (e) => e.time > elapsedSeconds + duration * 0.005,
    )
    if (nextEv) {
      seekTime(nextEv.time)
      return
    }
    seekTime(Math.min(duration, elapsedSeconds + duration / 10))
  }, [scenario.events, elapsedSeconds, duration, seekTime])

  const stepBackward = useCallback(() => {
    const sorted = [...scenario.events].sort((a, b) => b.time - a.time)
    const prevEv = sorted.find(
      (e) => e.time < elapsedSeconds - duration * 0.005,
    )
    if (prevEv) {
      seekTime(prevEv.time)
      return
    }
    seekTime(Math.max(0, elapsedSeconds - duration / 10))
  }, [scenario.events, elapsedSeconds, duration, seekTime])

  const currentStep = Math.round((elapsedSeconds / duration) * maxStepIndex)

  const snapshot = useMemo(
    () => evaluateMotionAtTime(scenario, elapsedSeconds),
    [scenario, elapsedSeconds],
  )

  return {
    status,
    elapsedSeconds,
    duration,
    currentStep,
    totalSteps,
    speed,
    snapshot,
    reducedMotion,
    play,
    pause,
    togglePlayPause,
    restart,
    stepBackward,
    stepForward,
    seekStep,
    seekTime,
    setSpeed,
  }
}
