import type { AssetNameIn } from "@/lib/assets"

import { FeedbackState, type FeedbackProps } from "./feedback-state"
import { RecoveryRetry } from "./recovery-retry"

export function ErrorState({
  error = "500",
  retryAt,
  action,
  ...props
}: FeedbackProps & { error?: AssetNameIn<"errors">; retryAt?: number }) {
  const timedRetry =
    (error === "429" || error === "503") &&
    retryAt !== undefined &&
    Number.isSafeInteger(retryAt) &&
    typeof action?.onClick === "function" ? (
      <RecoveryRetry key={retryAt} deadline={retryAt} action={action} />
    ) : undefined
  return (
    <FeedbackState
      illustration={error}
      announcement={error === "404" ? undefined : "alert"}
      status
      code={error === "offline" ? undefined : error}
      action={action}
      {...props}
      primaryControl={timedRetry ?? props.primaryControl}
    />
  )
}
