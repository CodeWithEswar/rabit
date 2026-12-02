import type { AssetNameIn } from "@/lib/assets"

import { FeedbackState, type FeedbackProps } from "./feedback-state"

export function EmptyState({
  illustration = "generic-empty",
  ...props
}: FeedbackProps & { illustration?: AssetNameIn<"empty"> }) {
  return (
    <FeedbackState
      illustration={illustration}
      announcement="status"
      {...props}
    />
  )
}
