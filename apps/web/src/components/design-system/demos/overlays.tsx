"use client"

import * as UI from "@rabit/ui"

import { Icon } from "@rabit/ui/icons"
import Link from "next/link"

import * as React from "react"

import type { DemoProps } from "../demo-types"
import type { ComponentType } from "react"

function DialogExample() {
  return (
    <>
      <UI.Dialog
        title="Rename draft"
        description="Give this example draft a short name."
        trigger={<UI.Button variant="outline">Rename draft</UI.Button>}
      >
        <UI.Stack>
          <UI.Input aria-label="Draft name" defaultValue="Rabit UI" />
          <UI.DialogClose asChild>
            <UI.Button onClick={() => UI.toast.success("Draft renamed")}>
              Save changes
            </UI.Button>
          </UI.DialogClose>
        </UI.Stack>
      </UI.Dialog>
    </>
  )
}

function AlertDialogExample() {
  return (
    <>
      <UI.AlertDialog
        destructive
        title="Remove this draft?"
        description="The draft will be removed from this example. Published content is unaffected."
        confirmLabel="Remove draft"
        cancelLabel="Keep draft"
        trigger={<UI.Button variant="destructive">Remove draft</UI.Button>}
        onConfirm={() => UI.toast.success("Draft removed")}
      />
    </>
  )
}

function DrawerExample() {
  return (
    <>
      <UI.Drawer
        title="Preview settings"
        description="Review the active settings."
        trigger={<UI.Button variant="outline">Open drawer</UI.Button>}
      >
        <UI.Label htmlFor="drawer-lines">Show line numbers</UI.Label>
        <UI.Switch id="drawer-lines" defaultChecked />
      </UI.Drawer>
    </>
  )
}

function SheetExample() {
  return (
    <>
      <UI.Sheet
        title="Workspace details"
        description="Review the configuration without leaving this screen."
        side="right"
        trigger={<UI.Button variant="outline">Open sheet</UI.Button>}
      >
        <UI.DescriptionList>
          <UI.KeyValue label="Mode" value="Preview" />
          <UI.KeyValue label="Theme" value="Solid Bevel" />
        </UI.DescriptionList>
      </UI.Sheet>
    </>
  )
}

function PopoverExample() {
  return (
    <>
      <UI.Popover
        trigger={<UI.Button variant="outline">Display options</UI.Button>}
      >
        <label className="ui-choice">
          <UI.Checkbox defaultChecked /> Show notes
        </label>
      </UI.Popover>
    </>
  )
}

function DropdownMenuExample() {
  return (
    <>
      <UI.DropdownMenu
        trigger={
          <UI.Button
            variant="outline"
            trailing={<Icon name="chevron" size={16} />}
          >
            Draft actions
          </UI.Button>
        }
        actions={[
          {
            id: "rename",
            label: "Rename draft",
            onSelect: () => UI.toast.info("Rename selected"),
          },
          {
            id: "copy",
            label: "Duplicate draft",
            onSelect: () => UI.toast.success("Draft duplicated"),
          },
        ]}
      />
    </>
  )
}

function ContextMenuExample() {
  return (
    <>
      <UI.ContextMenu
        actions={[
          {
            id: "copy",
            label: "Copy file path",
            onSelect: () => UI.toast.info("Copy file path selected"),
          },
        ]}
      >
        <UI.Button variant="outline">Right-click this example</UI.Button>
      </UI.ContextMenu>
    </>
  )
}

function TooltipExample() {
  return (
    <>
      <UI.Tooltip content="Copy the current filename">
        <UI.IconButton
          label="Copy filename"
          onClick={() => UI.toast.info("Filename example")}
        >
          <Icon name="copy" size={16} />
        </UI.IconButton>
      </UI.Tooltip>
    </>
  )
}

function HoverCardExample() {
  return (
    <>
      <UI.HoverCard
        trigger={
          <UI.Button variant="link" asChild>
            <Link href="/design-system">Rabit UI</Link>
          </UI.Button>
        }
      >
        <strong>Rabit UI</strong>
        <p>Shared primitives and Solid Bevel tokens.</p>
      </UI.HoverCard>
    </>
  )
}

function CommandDialogExample() {
  const [open, setOpen] = React.useState(false)
  return (
    <>
      <UI.CommandDialog
        trigger={
          <UI.Button
            variant="outline"
            leading={<Icon name="search" size={16} />}
          >
            Find an action
          </UI.Button>
        }
        title="Example commands"
        placeholder="Filter actions…"
        open={open}
        onOpenChange={setOpen}
      >
        <UI.CommandItem
          onSelect={() => {
            setOpen(false)
            UI.toast.success("Preview opened")
          }}
        >
          Open preview
        </UI.CommandItem>
        <UI.CommandItem
          onSelect={() => {
            setOpen(false)
            UI.toast.info("Source selected")
          }}
        >
          View source
        </UI.CommandItem>
      </UI.CommandDialog>
    </>
  )
}

const demos: Record<string, ComponentType<DemoProps>> = {
  dialog: DialogExample,
  "alert-dialog": AlertDialogExample,
  drawer: DrawerExample,
  sheet: SheetExample,
  popover: PopoverExample,
  "dropdown-menu": DropdownMenuExample,
  "context-menu": ContextMenuExample,
  tooltip: TooltipExample,
  "hover-card": HoverCardExample,
  "command-dialog": CommandDialogExample,
}

export default function CategoryDemo(props: DemoProps) {
  const Demo = demos[props.name]
  return Demo ? <Demo {...props} /> : null
}
