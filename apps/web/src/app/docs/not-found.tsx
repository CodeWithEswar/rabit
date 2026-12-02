import { ErrorState } from "@/components/feedback"

export default function NotFound() {
  return (
    <div className="docs-index">
      <ErrorState
        error="404"
        layout="full-page"
        title="Documentation page not found"
        description="This guide may have moved. Find an available subject in the documentation index."
        action={{ href: "/docs", label: "Back to documentation" }}
      />
    </div>
  )
}
