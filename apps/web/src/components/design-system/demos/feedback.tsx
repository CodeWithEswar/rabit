"use client"

import * as UI from "@rabit/ui"
import { useState, type ComponentType } from "react"

import * as AppState from "@/components/feedback"
import { rabitAssets, type AssetNameIn } from "@/lib/assets"

import type { DemoProps } from "../demo-types"

function AlertExample() {
  return (
    <>
      <UI.Alert title="Check the configuration" variant="warning">
        The example environment is missing one setting.
      </UI.Alert>
    </>
  )
}

function CalloutExample() {
  return (
    <>
      <UI.Callout title="Important" variant="important">
        Build consistent foundations before introducing feature-specific
        components.
      </UI.Callout>
    </>
  )
}

function ToastExample() {
  return (
    <>
      <UI.Cluster>
        <UI.Button
          variant="outline"
          onClick={() =>
            UI.toast.success("Settings saved", {
              description: "Your preview preferences are up to date.",
            })
          }
        >
          Show success toast
        </UI.Button>
        <UI.Button
          variant="ghost"
          onClick={() =>
            UI.toast.error("Could not save", {
              description: "Try again when the connection returns.",
            })
          }
        >
          Show error toast
        </UI.Button>
        <UI.Button
          variant="ghost"
          onClick={() => UI.toast.warning("Storage is almost full")}
        >
          Show warning toast
        </UI.Button>
        <UI.Button
          variant="ghost"
          onClick={() => UI.toast.info("Preview refreshed")}
        >
          Show info toast
        </UI.Button>
        <UI.Button
          variant="ghost"
          onClick={() =>
            UI.toast.promise(
              new Promise<void>((resolve) => setTimeout(resolve, 1600)),
              {
                loading: "Preparing preview",
                success: "Preview ready",
              },
            )
          }
        >
          Show loading toast
        </UI.Button>
      </UI.Cluster>
    </>
  )
}

function InlineMessageExample() {
  return (
    <>
      <UI.InlineMessage variant="success">
        The configuration is valid.
      </UI.InlineMessage>
    </>
  )
}

function EmptyStateExample() {
  return (
    <>
      <AppState.EmptyState
        illustration="no-bookmarks"
        action={{ label: "Browse components", href: "/design-system" }}
      />
    </>
  )
}

const errorVariants = rabitAssets.filter((asset) => asset.category === "errors")

function ErrorStateExample() {
  const [error, setError] = useState<AssetNameIn<"errors">>("500")
  return (
    <UI.Stack>
      <UI.SelectField
        label="Error variant"
        value={error}
        onValueChange={(value) => {
          const variant = errorVariants.find(({ id }) => id === value)
          if (variant) setError(variant.id)
        }}
        options={errorVariants.map(({ id, title }) => ({
          value: id,
          label: id === "offline" ? title : `${id} · ${title}`,
        }))}
      />
      <AppState.ErrorState
        key={error}
        error={error}
        action={{ label: "Return to Rabit", href: "/" }}
      />
    </UI.Stack>
  )
}

function LoadingStateExample() {
  return (
    <>
      <AppState.LoadingState title="Loading preview" />
    </>
  )
}

function SuccessStateExample() {
  return (
    <>
      <AppState.SuccessState
        title="Preview published"
        description="The example is ready to share."
      />
    </>
  )
}

function OfflineStateExample() {
  const [connection, setConnection] = useState("offline")
  return (
    <UI.Stack>
      <UI.SelectField
        label="Connection preview"
        value={connection}
        onValueChange={setConnection}
        options={[
          { value: "offline", label: "Offline" },
          { value: "online", label: "Reconnected" },
        ]}
      />
      {connection === "offline" ? (
        <AppState.OfflineState />
      ) : (
        <AppState.OnlineState />
      )}
    </UI.Stack>
  )
}

function MaintenanceStateExample() {
  return (
    <>
      <AppState.MaintenanceState
        title="Maintenance in progress"
        description="This example shows the message for a planned outage."
      />
    </>
  )
}

function SkeletonExample() {
  return (
    <>
      <UI.Stack aria-busy="true">
        <UI.Skeleton style={{ width: "48%" }} />
        <UI.Skeleton style={{ width: "100%" }} />
        <UI.Skeleton style={{ width: "76%" }} />
        <span className="sr-only">Loading example</span>
      </UI.Stack>
    </>
  )
}

function SpinnerExample() {
  return (
    <>
      <UI.Cluster>
        <UI.Spinner label="Loading example" />
        <UI.Text variant="small">Fetching reference…</UI.Text>
      </UI.Cluster>
    </>
  )
}

function ProgressExample() {
  return (
    <>
      <UI.Stack gap={8}>
        <UI.Text variant="small">Learning progress · 65%</UI.Text>
        <UI.Progress label="Learning progress" value={65} />
      </UI.Stack>
    </>
  )
}

function CircularProgressExample() {
  return (
    <>
      <UI.CircularProgress label="Build completed" value={65} size={64} />
    </>
  )
}

function StatusIndicatorExample() {
  return (
    <>
      <UI.Cluster gap={16}>
        <UI.StatusIndicator status="success">Operational</UI.StatusIndicator>
        <UI.StatusIndicator status="warning">Pending</UI.StatusIndicator>
        <UI.StatusIndicator status="danger">Failed</UI.StatusIndicator>
        <UI.StatusIndicator status="note">Draft</UI.StatusIndicator>
      </UI.Cluster>
    </>
  )
}

const demos: Record<string, ComponentType<DemoProps>> = {
  alert: AlertExample,
  callout: CalloutExample,
  toast: ToastExample,
  "inline-message": InlineMessageExample,
  "empty-state": EmptyStateExample,
  "error-state": ErrorStateExample,
  "loading-state": LoadingStateExample,
  "success-state": SuccessStateExample,
  "offline-state": OfflineStateExample,
  "maintenance-state": MaintenanceStateExample,
  skeleton: SkeletonExample,
  spinner: SpinnerExample,
  progress: ProgressExample,
  "circular-progress": CircularProgressExample,
  "status-indicator": StatusIndicatorExample,
}

export default function CategoryDemo(props: DemoProps) {
  const Demo = demos[props.name]
  return Demo ? <Demo {...props} /> : null
}
