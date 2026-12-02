import { FeedbackState, type FeedbackProps } from "./feedback-state"

export function LoadingState({ animate = true, ...props }: FeedbackProps) {
  return (
    <FeedbackState
      illustration="loading"
      announcement="status"
      animate={animate}
      {...props}
    />
  )
}
