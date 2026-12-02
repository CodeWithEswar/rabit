import { Button } from "@rabit/ui"
import { cn } from "@rabit/ui/lib/utils"
import Link from "next/link"
import type { MouseEventHandler, ReactNode } from "react"

import {
  RabitIllustration,
  type IllustrationName,
} from "@/components/illustrations"
import { getRabitAsset } from "@/lib/assets"
import { StatusArtwork } from "./status-artwork"
import { StatusScene } from "./status-scene"

export type FeedbackAction = { label: string } & (
  | { href: string; onClick?: never }
  | {
      href?: never
      onClick: MouseEventHandler<HTMLButtonElement>
      pending?: boolean
    }
)

export interface FeedbackProps {
  title?: string | null
  description?: string | null
  layout?: "compact" | "full-page"
  action?: FeedbackAction
  primaryControl?: ReactNode
  secondaryAction?: FeedbackAction
  secondaryControl?: ReactNode
  details?: ReactNode
  className?: string
  animate?: boolean
  artwork?: ReactNode
}

interface StateProps extends FeedbackProps {
  illustration: IllustrationName
  announcement?: "status" | "alert"
  status?: boolean
  code?: string
}

function Action({
  action,
  secondary,
  solid,
}: {
  action?: FeedbackAction
  secondary?: boolean
  solid?: boolean
}) {
  if (!action?.label.trim()) return null
  const variant = secondary ? (solid ? "secondary" : "outline") : "primary"
  if (typeof action.onClick === "function") {
    return (
      <Button
        variant={variant}
        onClick={action.onClick}
        size="lg"
        loading={action.pending}
      >
        {action.label}
      </Button>
    )
  }

  const href = action.href?.trim()
  if (!href) return null
  if (href.startsWith("/") && !href.startsWith("//") && !/[\s\\]/.test(href)) {
    return (
      <Button asChild variant={variant} size="lg">
        <Link href={href}>{action.label}</Link>
      </Button>
    )
  }
  if (/^(?:#[^\s]+|https?:\/\/[^\s]+|(?:mailto|tel):[^\s]+)$/i.test(href)) {
    return (
      <Button asChild variant={variant} size="lg">
        <a href={href}>{action.label}</a>
      </Button>
    )
  }
  return null
}

export function FeedbackState({
  illustration,
  title,
  description,
  layout = "compact",
  action,
  secondaryAction,
  primaryControl,
  secondaryControl,
  details,
  className,
  animate,
  artwork,
  announcement,
  status,
  code,
}: StateProps) {
  const asset = getRabitAsset(illustration)
  const heading = title === undefined ? asset.title : title
  const copy = description === undefined ? asset.description : description
  const Heading = layout === "full-page" ? "h1" : "h2"

  const art =
    artwork ??
    (status ? (
      <StatusScene
        name={illustration}
        code={code}
        animate={animate !== false}
      />
    ) : (
      <RabitIllustration
        name={illustration}
        size={layout === "full-page" ? "lg" : "sm"}
        decorative
        animate={animate}
        priority={layout === "full-page"}
      />
    ))
  const content = (
    <>
      {heading || copy ? (
        <div className="rabit-feedback-copy" role={announcement}>
          {code && <span className="rabit-status-code">{code}</span>}
          {heading && <Heading>{heading}</Heading>}
          {copy && <p>{copy}</p>}
        </div>
      ) : null}
      <div className="rabit-feedback-actions">
        {primaryControl ?? <Action action={action} />}
        <Action action={secondaryAction} secondary solid={status} />
        {secondaryControl}
      </div>
      {details}
    </>
  )

  return (
    <section
      className={cn("rabit-feedback", className)}
      data-layout={layout}
      data-rabit-status={status || undefined}
      data-status-code={code}
      data-status-motion={status && animate !== false ? "" : undefined}
    >
      {status ? (
        <div className="rabit-status-grid">
          <div className="rabit-status-content">{content}</div>
          <StatusArtwork>{art}</StatusArtwork>
        </div>
      ) : (
        <>
          {art}
          {content}
        </>
      )}
    </section>
  )
}
