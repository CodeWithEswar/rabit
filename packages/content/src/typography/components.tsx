import { Callout, InlineCode, Table, TableCell } from "@rabit/ui"
import type { ComponentProps, ReactNode } from "react"

const titles = {
  information: "Information",
  note: "Note",
  tip: "Tip",
  important: "Important",
  warning: "Warning",
  danger: "Danger",
  success: "Success",
  remember: "Remember",
} as const
const variants = {
  information: "information",
  note: "note",
  tip: "success",
  important: "warning",
  warning: "warning",
  danger: "danger",
  success: "success",
  remember: "note",
} as const

export type CalloutTone = keyof typeof titles

export function ContentCallout({
  tone = "note",
  title,
  children,
}: {
  tone?: CalloutTone
  title?: string
  children: ReactNode
}) {
  return (
    <Callout
      variant={variants[tone]}
      title={title ?? titles[tone]}
      className="rc-callout"
    >
      {children}
    </Callout>
  )
}

export function ContentDivision(
  props: ComponentProps<"div"> & { "data-tone"?: CalloutTone },
) {
  const { "data-tone": tone, ...rest } = props
  if (tone && Object.hasOwn(titles, tone))
    return <ContentCallout tone={tone}>{rest.children}</ContentCallout>
  return <div {...rest} />
}

export function ContentArticle({
  children,
  className,
}: {
  children: ReactNode
  className?: string
}) {
  return (
    <article className={["rc-prose", className].filter(Boolean).join(" ")}>
      {children}
    </article>
  )
}

export const proseComponents = {
  code: InlineCode,
  table: (props: ComponentProps<"table">) => (
    <Table label="Technical table" {...props} />
  ),
  th: (props: ComponentProps<"th">) => <TableCell header {...props} />,
  td: (props: ComponentProps<"td">) => <TableCell {...props} />,
  div: ContentDivision,
}
