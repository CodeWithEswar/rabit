"use client"

import { useTransition } from "react"
import { ErrorState } from "@/components/feedback"
import { RecoveryDetails } from "@/components/feedback/recovery-details"

export default function DocsError({
  retry,
  error,
}: {
  retry: () => void
  error?: Error & { digest?: string }
}) {
  const [pending, startRetry] = useTransition()
  return (
    <div className="docs-index">
      <ErrorState
        error="500"
        layout="full-page"
        title="Could not load this documentation"
        description="Try reopening the article."
        action={{
          onClick: () => startRetry(retry),
          label: "Try again",
          pending,
        }}
        secondaryAction={{ href: "/docs", label: "Back to documentation" }}
        details={<RecoveryDetails digest={error?.digest} />}
      />
    </div>
  )
}
