"use client"

import { useOnlineStatus } from "@rabit/foundation/connectivity"
import { toast } from "@rabit/ui"
import { useEffect, useRef } from "react"
import { OfflineState } from "./offline-state"
import { OnlineState } from "./online-state"

const noticeId = "rabit-connection"

export function ConnectionFeedback() {
  const online = useOnlineStatus()
  const previous = useRef(true)

  useEffect(() => {
    if (online === previous.current) return

    // Publish after the toaster has subscribed, including on an offline mount.
    const frame = window.requestAnimationFrame(() => {
      previous.current = online
      const State = online ? OnlineState : OfflineState
      const copy = !online
        ? {
            description:
              "Check your connection. You can keep reading this page while you reconnect.",
          }
        : {}

      toast(<State {...copy} />, {
        id: noticeId,
        className: "rabit-connection-toast",
        duration: online ? 4500 : Infinity,
      })
    })
    return () => window.cancelAnimationFrame(frame)
  }, [online])

  return null
}
