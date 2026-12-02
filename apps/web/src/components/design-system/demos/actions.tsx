"use client"

import * as UI from "@rabit/ui"

import { Icon } from "@rabit/ui/icons"

import * as React from "react"

import type { DemoProps } from "../demo-types"
import type { ComponentType } from "react"

function ButtonExample({ controls }: DemoProps) {
  return (
    <>
      <UI.Button
        variant={controls.variant}
        size={controls.size}
        disabled={controls.disabled}
        loading={controls.loading}
        leading={<Icon name="check" size={16} />}
        onClick={() => UI.toast.success("Changes saved")}
      >
        Save changes
      </UI.Button>
    </>
  )
}

function IconButtonExample() {
  return (
    <>
      <UI.IconButton
        label="Refresh preview"
        variant="outline"
        onClick={() => UI.toast.info("Preview refreshed")}
      >
        <Icon name="refresh" size={18} />
      </UI.IconButton>
    </>
  )
}

function ButtonGroupExample() {
  return (
    <>
      <UI.ButtonGroup aria-label="File actions">
        <UI.Button
          variant="outline"
          onClick={() => UI.toast.success("File saved")}
        >
          Save
        </UI.Button>
        <UI.Button
          variant="outline"
          onClick={() => UI.toast.info("Draft copied")}
        >
          Duplicate
        </UI.Button>
      </UI.ButtonGroup>
    </>
  )
}

function SplitButtonExample() {
  return (
    <>
      <UI.SplitButton
        onClick={() => UI.toast.success("Draft saved")}
        actions={[
          {
            id: "snapshot",
            label: "Save a snapshot",
            onSelect: () => UI.toast.success("Snapshot saved"),
          },
        ]}
        menuLabel="More save actions"
      >
        Save draft
      </UI.SplitButton>
    </>
  )
}

function ToggleButtonExample() {
  const [wrapped, setWrapped] = React.useState(false)
  return (
    <>
      <UI.ToggleButton
        pressed={wrapped}
        onClick={() => setWrapped(!wrapped)}
        leading={<Icon name="wrap-text" size={16} />}
      >
        Wrap text
      </UI.ToggleButton>
    </>
  )
}

const demos: Record<string, ComponentType<DemoProps>> = {
  button: ButtonExample,
  "icon-button": IconButtonExample,
  "button-group": ButtonGroupExample,
  "split-button": SplitButtonExample,
  "toggle-button": ToggleButtonExample,
}

export default function CategoryDemo(props: DemoProps) {
  const Demo = demos[props.name]
  return Demo ? <Demo {...props} /> : null
}
