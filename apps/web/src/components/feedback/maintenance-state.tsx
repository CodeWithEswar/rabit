import { FeedbackState, type FeedbackProps } from "./feedback-state"

export function MaintenanceState(props: FeedbackProps) {
  return (
    <FeedbackState
      illustration="maintenance"
      announcement="status"
      status
      {...props}
    />
  )
}
