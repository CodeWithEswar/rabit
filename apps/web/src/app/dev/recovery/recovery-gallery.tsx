"use client"

import { Button, Switch } from "@rabit/ui"
import { Icon } from "@rabit/ui/icons"
import { useState } from "react"
import { FeedbackState } from "@/components/feedback/feedback-state"
import { RecoveryRetry } from "@/components/feedback/recovery-retry"
import {
  StatusScene,
  type StatusSceneName as Scene,
} from "@/components/feedback/status-scene"
import { getRabitAsset } from "@/lib/assets"
import { retryDeadline } from "@/lib/recovery/retry-after"
import { PlaygroundSelect } from "../playground-select"

const variants = {
  "400": ["Bad request", "Check the request and try again."],
  "401": ["Sign-in required", "Sign in to continue."],
  "403": ["Access denied", "You do not have permission to open this resource."],
  "404": [
    "Page not found",
    "The page might have moved or the address may be incomplete.",
  ],
  "405": [
    "Method not allowed",
    "This resource does not support the requested operation.",
  ],
  "408": ["Request timed out", "The request took too long to reach Rabit."],
  "409": [
    "Conflicting changes",
    "Review the latest changes before submitting yours.",
  ],
  "410": ["Resource removed", "This resource is no longer available."],
  "413": ["File too large", "Choose a smaller file and try again."],
  "422": [
    "Check your information",
    "Review the highlighted fields and submit again.",
  ],
  "429": ["Too many requests", "Wait before trying again."],
  "500": ["Something went wrong", "Try again or return to a working page."],
  "502": [
    "Bad gateway",
    "The upstream service could not complete the request.",
  ],
  "503": ["Service unavailable", "Try again in a moment."],
  "504": ["Gateway timeout", "The upstream response took too long."],
  offline: ["You're offline", "Check your connection to continue."],
  success: ["You're back online", "Your browser has reconnected."],
  maintenance: [
    getRabitAsset("maintenance").title,
    "Maintenance is in progress.",
  ],
  "session-expired": ["Session expired", "Sign in again to continue."],
  "email-verification": [
    "Verify your email",
    "Confirm your email address to continue.",
  ],
  "expired-link": ["This link has expired", "Open a fresh link to continue."],
} satisfies Record<Scene, [string, string]>

export function RecoveryGallery() {
  const [scene, setScene] = useState<Scene>("404")
  const [layout, setLayout] = useState("full-page")
  const [width, setWidth] = useState("100%")
  const [animate, setAnimate] = useState(true)
  const [replay, setReplay] = useState(0)
  const [retryAt, setRetryAt] = useState<number>()
  const [title, description] = variants[scene]
  const code = /^\d{3}$/.test(scene) ? scene : undefined

  return (
    <div className="dev-recovery-workbench">
      <div
        className="dev-control-panel dev-recovery-settings"
        role="group"
        aria-label="Recovery preview settings"
      >
        <div className="dev-recovery-fields">
          <PlaygroundSelect
            label="Recovery state"
            value={scene}
            onValueChange={(value) => {
              if (Object.hasOwn(variants, value)) {
                setScene(value as Scene)
                setRetryAt(undefined)
              }
            }}
            options={Object.entries(variants).map(([id, [label]]) => ({
              value: id,
              label: /^\d{3}$/.test(id) ? `${id} · ${label}` : label,
            }))}
          />
          <PlaygroundSelect
            label="Presentation"
            value={layout}
            onValueChange={setLayout}
            options={[
              { value: "full-page", label: "Full page" },
              { value: "compact", label: "Compact panel" },
              { value: "inline", label: "Inline message" },
            ]}
          />
          <PlaygroundSelect
            label="Preview width"
            value={width}
            onValueChange={setWidth}
            options={[
              { value: "100%", label: "Available width" },
              { value: "770px", label: "Tablet" },
              { value: "390px", label: "Phone" },
              { value: "320px", label: "Small phone" },
            ]}
          />
        </div>
        <div className="dev-recovery-actions">
          <label>
            <Switch
              checked={!animate}
              onCheckedChange={(checked) => setAnimate(!checked)}
            />
            Reduce motion
          </label>
          <Button
            size="sm"
            variant="secondary"
            leading={<Icon name="refresh" size={16} />}
            disabled={!animate}
            onClick={() => setReplay((sequence) => sequence + 1)}
          >
            Replay
          </Button>
        </div>
        {(scene === "429" || scene === "503") && layout !== "inline" && (
          <Button
            variant="secondary"
            size="sm"
            className="justify-self-start"
            onClick={() => setRetryAt(retryDeadline("5", Date.now()))}
          >
            Simulate a 5-second Retry-After
          </Button>
        )}
      </div>
      <section
        className="dev-preview-frame"
        aria-labelledby="dev-recovery-preview-title"
      >
        <div className="dev-preview-bar">
          <h2 id="dev-recovery-preview-title">Preview</h2>
          <span>
            {width === "100%"
              ? "Fluid width"
              : `${parseInt(width, 10)} px preset`}
          </span>
        </div>
        <div className="dev-preview-stage">
          <div className="max-w-full min-w-0" style={{ width }}>
            {layout === "inline" ? (
              <p className="rounded-lg bg-surface-recessed p-4">
                <strong>{title}. </strong>
                {description}
              </p>
            ) : (
              <FeedbackState
                key={`${scene}-${replay}`}
                illustration="404"
                status
                code={code}
                title={title}
                description={description}
                layout={layout === "full-page" ? "full-page" : "compact"}
                animate={animate}
                artwork={
                  <StatusScene name={scene} code={code} animate={animate} />
                }
                action={{ href: "/", label: "Return to Rabit" }}
                primaryControl={
                  retryAt === undefined ? undefined : (
                    <RecoveryRetry
                      key={retryAt}
                      deadline={retryAt}
                      action={{
                        label: "Replay after wait",
                        onClick: () => {
                          setRetryAt(undefined)
                          setReplay(replay + 1)
                        },
                      }}
                    />
                  )
                }
              />
            )}
          </div>
        </div>
      </section>
    </div>
  )
}
