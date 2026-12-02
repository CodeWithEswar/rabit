"use client"

import { Button } from "@rabit/ui"
import { Icon } from "@rabit/ui/icons"
import { useState } from "react"

export function RecoveryDetails({ digest }: { digest: string | undefined }) {
  const [copy, setCopy] = useState<"idle" | "copied" | "failed">("idle")
  if (!digest || !/^[a-z\d-]{1,64}$/i.test(digest)) return null

  return (
    <details className="rabit-recovery-details">
      <summary>Technical details</summary>
      <div>
        <span>Error reference</span>
        <code>{digest}</code>
        <Button
          size="sm"
          variant="secondary"
          leading={<Icon name="copy" size={12} />}
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(digest)
              setCopy("copied")
            } catch {
              setCopy("failed")
            }
          }}
        >
          Copy reference
        </Button>
        <span role="status">
          {copy === "copied"
            ? "Reference copied"
            : copy === "failed"
              ? "Select the reference to copy it"
              : ""}
        </span>
      </div>
    </details>
  )
}
