"use client"

import * as UI from "@rabit/ui"

import { Icon } from "@rabit/ui/icons"

import * as React from "react"

import type { DemoProps } from "../demo-types"
import type { ComponentType } from "react"

function ExampleTable({
  striped,
  stickyHeader,
  caption = "Example build results",
}: {
  striped?: boolean
  stickyHeader?: boolean
  caption?: string
}) {
  return (
    <UI.Table label={caption} striped={striped} stickyHeader={stickyHeader}>
      <UI.TableCaption>{caption}</UI.TableCaption>
      <UI.TableHeader>
        <UI.TableRow>
          <UI.TableCell header>Component</UI.TableCell>
          <UI.TableCell header>Result</UI.TableCell>
          <UI.TableCell header numeric>
            Tests
          </UI.TableCell>
        </UI.TableRow>
      </UI.TableHeader>
      <UI.TableBody>
        <UI.TableRow>
          <UI.TableCell header scope="row">
            Button
          </UI.TableCell>
          <UI.TableCell>Passed</UI.TableCell>
          <UI.TableCell numeric>8</UI.TableCell>
        </UI.TableRow>
        <UI.TableRow>
          <UI.TableCell header scope="row">
            Select
          </UI.TableCell>
          <UI.TableCell>Passed</UI.TableCell>
          <UI.TableCell numeric>12</UI.TableCell>
        </UI.TableRow>
      </UI.TableBody>
    </UI.Table>
  )
}

function BadgeExample() {
  return (
    <>
      <UI.Cluster>
        <UI.Badge tone="success">Passed</UI.Badge>
        <UI.Badge tone="warning">Pending</UI.Badge>
        <UI.Badge>Draft</UI.Badge>
      </UI.Cluster>
    </>
  )
}

function TagExample() {
  return (
    <>
      <UI.Cluster>
        <UI.Tag>TypeScript</UI.Tag>
        <UI.Tag>Accessibility</UI.Tag>
      </UI.Cluster>
    </>
  )
}

function ChipExample() {
  const [active, setActive] = React.useState(false)
  return (
    <>
      <UI.Chip aria-pressed={active} onClick={() => setActive(!active)}>
        Include archived
      </UI.Chip>
    </>
  )
}

function AvatarExample() {
  return (
    <>
      <UI.Avatar name="Alex Chen" size={48} />
    </>
  )
}

function AvatarGroupExample() {
  return (
    <>
      <UI.AvatarGroup label="Example reviewers">
        <UI.Avatar name="Alex Chen" />
        <UI.Avatar name="Jordan Lee" />
        <UI.Avatar name="Sam Patel" />
      </UI.AvatarGroup>
    </>
  )
}

function CountIndicatorExample() {
  return (
    <>
      <UI.CountIndicator count={112} max={99} label="items" />
    </>
  )
}

function KeyValueExample() {
  return (
    <>
      <UI.DescriptionList>
        <UI.KeyValue label="Runtime" value="Node.js 24" />
      </UI.DescriptionList>
    </>
  )
}

function DescriptionListExample() {
  return (
    <>
      <UI.DescriptionList>
        <UI.KeyValue label="Theme" value="Solid Bevel" />
        <UI.KeyValue label="Runtime" value="Node.js" />
      </UI.DescriptionList>
    </>
  )
}

function TimelineExample() {
  return (
    <>
      <UI.Timeline
        items={[
          { id: "draft", title: "Draft created", date: "Step 1" },
          {
            id: "review",
            title: "Review requested",
            date: "Step 2",
            description: "The example is ready for review.",
          },
        ]}
      />
    </>
  )
}

function ListItemExample() {
  return (
    <>
      <ul>
        <UI.ListItem
          leading={<Icon name="code" size={16} />}
          trailing={<UI.Badge>TSX</UI.Badge>}
        >
          button.tsx
        </UI.ListItem>
        <UI.ListItem
          leading={<Icon name="code" size={16} />}
          trailing={<UI.Badge>CSS</UI.Badge>}
        >
          theme.css
        </UI.ListItem>
      </ul>
    </>
  )
}

function TableExample() {
  return (
    <>
      <ExampleTable striped stickyHeader />
    </>
  )
}

function TableHeaderExample() {
  return (
    <>
      <ExampleTable />
    </>
  )
}

function TableBodyExample() {
  return (
    <>
      <ExampleTable striped />
    </>
  )
}

function TableRowExample() {
  return (
    <>
      <ExampleTable />
    </>
  )
}

function TableCellExample() {
  return (
    <>
      <ExampleTable />
    </>
  )
}

function TableCaptionExample() {
  return (
    <>
      <ExampleTable caption="Example component metrics" />
    </>
  )
}

const demos: Record<string, ComponentType<DemoProps>> = {
  badge: BadgeExample,
  tag: TagExample,
  chip: ChipExample,
  avatar: AvatarExample,
  "avatar-group": AvatarGroupExample,
  "count-indicator": CountIndicatorExample,
  "key-value": KeyValueExample,
  "description-list": DescriptionListExample,
  timeline: TimelineExample,
  "list-item": ListItemExample,
  table: TableExample,
  "table-header": TableHeaderExample,
  "table-body": TableBodyExample,
  "table-row": TableRowExample,
  "table-cell": TableCellExample,
  "table-caption": TableCaptionExample,
}

export default function CategoryDemo(props: DemoProps) {
  const Demo = demos[props.name]
  return Demo ? <Demo {...props} /> : null
}
