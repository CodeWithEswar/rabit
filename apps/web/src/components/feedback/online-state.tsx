import { FeedbackState, type FeedbackProps } from "./feedback-state"

export function OnlineState(props: FeedbackProps) {
  return (
    <FeedbackState
      illustration="success"
      announcement="status"
      status
      title="You're back online"
      description="Your browser has reconnected."
      {...props}
    />
  )
}
