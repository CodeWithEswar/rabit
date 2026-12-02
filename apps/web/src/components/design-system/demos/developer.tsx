"use client"

import * as UI from "@rabit/ui"

import * as React from "react"

import type { DemoProps } from "../demo-types"
import type { ComponentType } from "react"

function KbdExample() {
  return (
    <>
      <UI.Cluster>
        <UI.Kbd>Ctrl</UI.Kbd>
        <UI.Kbd>K</UI.Kbd>
      </UI.Cluster>
    </>
  )
}

function InlineCodeExample() {
  return (
    <>
      <p>
        Run <UI.InlineCode>pnpm dev</UI.InlineCode> to start the workspace.
      </p>
    </>
  )
}

function CopyButtonExample() {
  return (
    <>
      <UI.Cluster>
        <UI.InlineCode>pnpm dev</UI.InlineCode>
        <UI.CopyButton value="pnpm dev" label="Copy command" />
      </UI.Cluster>
    </>
  )
}

function CodeContainerExample() {
  const snippet =
    'import { Button } from "@rabit/ui"\n\nexport function SaveButton() {\n  return <Button variant="primary">Save changes</Button>\n}'
  return (
    <>
      <UI.CodeContainer code={snippet} filename="button.tsx" language="tsx" />
    </>
  )
}

function CodeHeaderExample() {
  return (
    <>
      <UI.CodeHeader label={<UI.FileLabel>button.tsx</UI.FileLabel>}>
        <UI.CopyButton value="export const example = true" />
      </UI.CodeHeader>
    </>
  )
}

function FileLabelExample() {
  return (
    <>
      <UI.FileLabel>packages/ui/src/index.ts</UI.FileLabel>
    </>
  )
}

function LanguageLabelExample() {
  return (
    <>
      <UI.LanguageLabel>TypeScript</UI.LanguageLabel>
    </>
  )
}

function TerminalContainerExample() {
  return (
    <>
      <UI.TerminalContainer
        output={"$ pnpm dev\n✓ Ready"}
        directory="~/rabit"
      />
    </>
  )
}

function OverflowContainerExample() {
  return (
    <>
      <UI.OverflowContainer label="Long command">
        <pre>
          <code>
            pnpm --filter @rabit/web exec playwright test --project chromium
            --reporter list
          </code>
        </pre>
      </UI.OverflowContainer>
    </>
  )
}

function WrapToggleExample() {
  const [wrapped, setWrapped] = React.useState(false)
  return (
    <>
      <UI.Stack>
        <UI.WrapToggle wrapped={wrapped} onWrappedChange={setWrapped} />
        <UI.OverflowContainer label="Wrapping example">
          <pre data-wrapped={wrapped || undefined}>
            <code>
              pnpm --filter @rabit/web exec playwright test --project chromium
              --reporter list
            </code>
          </pre>
        </UI.OverflowContainer>
      </UI.Stack>
    </>
  )
}

function ExpandButtonExample() {
  return (
    <>
      <UI.FullscreenContainer
        title="Expanded code"
        trigger={<UI.ExpandButton label="Expand example" />}
      >
        <UI.CodeContainer
          code={"export const theme = 'Solid Bevel'"}
          tools={false}
        />
      </UI.FullscreenContainer>
    </>
  )
}

function FullscreenContainerExample() {
  return (
    <>
      <UI.FullscreenContainer
        title="Expanded preview"
        trigger={<UI.Button variant="outline">Expand preview</UI.Button>}
      >
        <UI.Panel>This content has room to expand with the viewport.</UI.Panel>
      </UI.FullscreenContainer>
    </>
  )
}

function TechnicalMetadataExample() {
  return (
    <>
      <UI.TechnicalMetadata
        entries={[
          { label: "Runtime", value: "Node.js 24" },
          { label: "Language", value: "TypeScript" },
        ]}
      />
    </>
  )
}

function ComplexityLabelExample() {
  return (
    <>
      <UI.ComplexityLabel label="Time complexity" value="O(n log n)" />
    </>
  )
}

const demos: Record<string, ComponentType<DemoProps>> = {
  kbd: KbdExample,
  "inline-code": InlineCodeExample,
  "copy-button": CopyButtonExample,
  "code-container": CodeContainerExample,
  "code-header": CodeHeaderExample,
  "file-label": FileLabelExample,
  "language-label": LanguageLabelExample,
  "terminal-container": TerminalContainerExample,
  "overflow-container": OverflowContainerExample,
  "wrap-toggle": WrapToggleExample,
  "expand-button": ExpandButtonExample,
  "fullscreen-container": FullscreenContainerExample,
  "technical-metadata": TechnicalMetadataExample,
  "complexity-label": ComplexityLabelExample,
}

export default function CategoryDemo(props: DemoProps) {
  const Demo = demos[props.name]
  return Demo ? <Demo {...props} /> : null
}
