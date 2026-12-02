"use client"

import * as UI from "@rabit/ui"

import { Icon } from "@rabit/ui/icons"

import * as React from "react"

import type { DemoProps } from "../demo-types"
import type { ComponentType } from "react"

function BreadcrumbExample() {
  return (
    <>
      <UI.Breadcrumb
        items={[
          { label: "Design system", href: "/design-system" },
          { label: "Navigation" },
          { label: "Breadcrumb" },
        ]}
      />
    </>
  )
}

function TabsExample() {
  return (
    <>
      <UI.Tabs defaultValue="preview">
        <UI.TabsList aria-label="Example views">
          <UI.TabsTrigger value="preview">Preview</UI.TabsTrigger>
          <UI.TabsTrigger value="code">Code</UI.TabsTrigger>
        </UI.TabsList>
        <UI.TabsContent value="preview">Rendered component</UI.TabsContent>
        <UI.TabsContent value="code">
          <UI.InlineCode>&lt;Button /&gt;</UI.InlineCode>
        </UI.TabsContent>
      </UI.Tabs>
    </>
  )
}

function SegmentedControlExample() {
  return (
    <>
      <UI.SegmentedControl
        label="Preview density"
        options={[
          { value: "compact", label: "Compact" },
          { value: "comfortable", label: "Comfortable" },
        ]}
        defaultValue="compact"
      />
    </>
  )
}

function NavigationItemExample() {
  return (
    <>
      <UI.NavigationItem
        href="/design-system"
        active
        icon={<Icon name="book" size={16} />}
        count={3}
      >
        Design system
      </UI.NavigationItem>
    </>
  )
}

function NavigationGroupExample() {
  return (
    <>
      <UI.NavigationGroup label="Reference">
        <UI.NavigationItem href="/design-system">Overview</UI.NavigationItem>
        <UI.NavigationItem href="/design-system/forms/select">
          Select
        </UI.NavigationItem>
      </UI.NavigationGroup>
    </>
  )
}

function PaginationExample() {
  const [page, setPage] = React.useState(2)
  return (
    <>
      <UI.Pagination page={page} total={8} onPageChange={setPage} />
    </>
  )
}

function SidebarItemExample() {
  return (
    <>
      <UI.SidebarItem
        href="/design-system/forms/select"
        icon={<Icon name="filter" size={16} />}
        active
      >
        Select
      </UI.SidebarItem>
    </>
  )
}

function SidebarSectionExample() {
  return (
    <>
      <UI.SidebarSection label="Form controls" collapsible>
        <UI.SidebarItem href="/design-system/forms/input">Input</UI.SidebarItem>
        <UI.SidebarItem href="/design-system/forms/select">
          Select
        </UI.SidebarItem>
      </UI.SidebarSection>
    </>
  )
}

function AccordionExample() {
  return (
    <>
      <UI.Accordion
        defaultValue="keyboard"
        items={[
          {
            value: "keyboard",
            title: "Keyboard",
            content: "Use Arrow keys to move between headers.",
          },
          {
            value: "focus",
            title: "Focus",
            content: "Each header is a native button.",
          },
        ]}
      />
    </>
  )
}

function CollapsibleExample() {
  return (
    <>
      <UI.Collapsible label="Advanced options">
        <UI.Panel>These settings inherit their workspace defaults.</UI.Panel>
      </UI.Collapsible>
    </>
  )
}

function StepperExample() {
  return (
    <>
      <UI.Stepper steps={["Configure", "Review", "Publish"]} current={1} />
    </>
  )
}

function TreeViewExample() {
  return (
    <>
      <UI.TreeView
        label="Example project files"
        defaultExpanded={["src"]}
        items={[
          {
            id: "src",
            label: "src",
            children: [
              { id: "app", label: "app.tsx" },
              {
                id: "ui",
                label: "components",
                children: [{ id: "button", label: "button.tsx" }],
              },
            ],
          },
        ]}
      />
    </>
  )
}

const demos: Record<string, ComponentType<DemoProps>> = {
  breadcrumb: BreadcrumbExample,
  tabs: TabsExample,
  "segmented-control": SegmentedControlExample,
  "navigation-item": NavigationItemExample,
  "navigation-group": NavigationGroupExample,
  pagination: PaginationExample,
  "sidebar-item": SidebarItemExample,
  "sidebar-section": SidebarSectionExample,
  accordion: AccordionExample,
  collapsible: CollapsibleExample,
  stepper: StepperExample,
  "tree-view": TreeViewExample,
}

export default function CategoryDemo(props: DemoProps) {
  const Demo = demos[props.name]
  return Demo ? <Demo {...props} /> : null
}
