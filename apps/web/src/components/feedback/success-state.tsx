import { FeedbackState, type FeedbackProps } from "./feedback-state"

export function SuccessState(props: FeedbackProps) {
  return (
    <FeedbackState illustration="success" announcement="status" {...props} />
  )
}
