"use client"

import { useTransition } from "react"
import { ErrorState } from "@/components/feedback"
import { RecoveryDetails } from "@/components/feedback/recovery-details"
import { StatusPage } from "@/components/feedback/status-page"

export default function ErrorBoundary({
  retry,
  error,
  standalone,
}: {
  retry: () => void
  error?: Error & { digest?: string }
  standalone?: boolean
}) {
  const [pending, startRetry] = useTransition()
  return (
    <StatusPage standalone={standalone}>
      <ErrorState
        error="500"
        layout="full-page"
        action={{
          onClick: () => startRetry(retry),
          label: "Try again",
          pending,
        }}
        secondaryAction={{ href: "/", label: "Return to Rabit" }}
        details={<RecoveryDetails digest={error?.digest} />}
      />
    </StatusPage>
  )
}
