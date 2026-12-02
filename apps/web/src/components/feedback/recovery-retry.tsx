"use client"

import { Button } from "@rabit/ui"
import { useEffect, useState, type MouseEventHandler } from "react"

export function RecoveryRetry({
  deadline,
  action,
}: {
  deadline: number
  action: {
    label: string
    onClick: MouseEventHandler<HTMLButtonElement>
    pending?: boolean
  }
}) {
  const [seconds, setSeconds] = useState<number | null>(null)
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined
    function update() {
      clearTimeout(timer)
      const remaining = deadline - Date.now()
      setSeconds(Math.max(0, Math.ceil(remaining / 1000)))
      if (remaining > 0) timer = setTimeout(update, remaining % 1000 || 1000)
    }

    const frame = requestAnimationFrame(update)
    document.addEventListener("visibilitychange", update)
    return () => {
      cancelAnimationFrame(frame)
      clearTimeout(timer)
      document.removeEventListener("visibilitychange", update)
    }
  }, [deadline])

  return (
    <div className="rabit-retry-action">
      <Button
        size="lg"
        disabled={seconds !== 0}
        loading={action.pending}
        onClick={action.onClick}
      >
        {action.label}
      </Button>
      {seconds !== null && seconds > 0 && (
        <p>
          Retry available in <span>{seconds} s</span>
        </p>
      )}
      <span role="status" className="sr-only">
        {seconds === 0 ? "Retry is available" : ""}
      </span>
    </div>
  )
}
