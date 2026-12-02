import { FeedbackState, type FeedbackProps } from "./feedback-state"

export function OfflineState(props: FeedbackProps) {
  return (
    <FeedbackState
      illustration="offline"
      announcement="alert"
      status
      {...props}
    />
  )
}
