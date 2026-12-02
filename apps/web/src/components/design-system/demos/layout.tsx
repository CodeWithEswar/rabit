"use client"

import * as UI from "@rabit/ui"

import type { DemoProps } from "../demo-types"
import type { ComponentType } from "react"

function CardExample() {
  return (
    <>
      <UI.Card>
        <UI.CardHeader>
          <UI.Text variant="card">Documentation</UI.Text>
        </UI.CardHeader>
        <UI.CardContent>
          <UI.Text variant="small">Structured technical knowledge.</UI.Text>
        </UI.CardContent>
        <UI.CardFooter>
          <UI.Button
            size="sm"
            variant="outline"
            onClick={() => UI.toast.info("Example selected")}
          >
            View example
          </UI.Button>
        </UI.CardFooter>
      </UI.Card>
    </>
  )
}

function PanelExample() {
  return (
    <>
      <UI.Panel variant="elevated">Build configuration</UI.Panel>
    </>
  )
}

function SectionExample() {
  return (
    <>
      <UI.Section heading="Workspace settings">
        <UI.Panel>Notifications and preferences</UI.Panel>
      </UI.Section>
    </>
  )
}

function InsetPanelExample() {
  return (
    <>
      <UI.InsetPanel>
        Derived settings follow the workspace default.
      </UI.InsetPanel>
    </>
  )
}

function StatCardExample() {
  return (
    <>
      <UI.StatCard
        label="Learning progress"
        value="65%"
        description="Example value"
      />
    </>
  )
}

function SeparatorExample() {
  return (
    <>
      <UI.Stack>
        <UI.Text variant="small">Source</UI.Text>
        <UI.Separator />
        <UI.Text variant="small">Output</UI.Text>
      </UI.Stack>
    </>
  )
}

function ContainerExample() {
  return (
    <>
      <UI.Container width="narrow">
        <UI.Panel>Content flows within the available width.</UI.Panel>
      </UI.Container>
    </>
  )
}

function StackExample() {
  return (
    <>
      <UI.Stack gap={12}>
        <UI.Panel>Source</UI.Panel>
        <UI.Panel>Output</UI.Panel>
      </UI.Stack>
    </>
  )
}

function ClusterExample() {
  return (
    <>
      <UI.Cluster gap={8}>
        <UI.Tag>TypeScript</UI.Tag>
        <UI.Tag>CSS</UI.Tag>
        <UI.Tag>Accessibility</UI.Tag>
      </UI.Cluster>
    </>
  )
}

function ResponsiveGridExample() {
  return (
    <>
      <UI.ResponsiveGrid minimum={140} gap={12}>
        <UI.Panel>Canvas</UI.Panel>
        <UI.Panel>Surface</UI.Panel>
        <UI.Panel>Elevated</UI.Panel>
      </UI.ResponsiveGrid>
    </>
  )
}

function ScrollAreaExample() {
  return (
    <>
      <UI.ScrollArea
        label="Example scrolling region"
        style={{ maxHeight: 110 }}
      >
        <UI.Stack>
          {["Source", "Tokens", "Components", "Examples", "Guidelines"].map(
            (label) => (
              <UI.Panel key={label}>{label}</UI.Panel>
            ),
          )}
        </UI.Stack>
      </UI.ScrollArea>
    </>
  )
}

const demos: Record<string, ComponentType<DemoProps>> = {
  card: CardExample,
  panel: PanelExample,
  section: SectionExample,
  "inset-panel": InsetPanelExample,
  "stat-card": StatCardExample,
  separator: SeparatorExample,
  container: ContainerExample,
  stack: StackExample,
  cluster: ClusterExample,
  "responsive-grid": ResponsiveGridExample,
  "scroll-area": ScrollAreaExample,
}

export default function CategoryDemo(props: DemoProps) {
  const Demo = demos[props.name]
  return Demo ? <Demo {...props} /> : null
}
