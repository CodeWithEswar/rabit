"use client"

import {
  AlertDialog,
  Badge,
  BevelFrame,
  Button,
  Callout,
  Card,
  CardContent,
  CopyButton,
  FieldDescription,
  InlineCode,
  Input,
  Label,
  Progress,
  SegmentedControl,
  SelectField,
  Stack,
  StatusIndicator,
  Surface,
  Switch,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  TerminalContainer,
  Text,
  toast,
} from "@rabit/ui"
import { Icon } from "@rabit/ui/icons"
import dynamic from "next/dynamic"
import { useId, useState } from "react"
import type { DemoControls } from "./demo-types"

const SourceCode = dynamic(() =>
  import("@rabit/content/code").then(({ CodeBlock }) => CodeBlock),
)

const demos = {
  actions: dynamic(() => import("./demos/actions")),
  forms: dynamic(() => import("./demos/forms")),
  layout: dynamic(() => import("./demos/layout")),
  navigation: dynamic(() => import("./demos/navigation")),
  overlays: dynamic(() => import("./demos/overlays")),
  feedback: dynamic(() => import("./demos/feedback")),
  "data-display": dynamic(() => import("./demos/data-display")),
  developer: dynamic(() => import("./demos/developer")),
}
const variants = [
  "primary",
  "secondary",
  "outline",
  "ghost",
  "destructive",
  "link",
] as const
const sizes = ["xs", "sm", "md", "lg", "xl", "icon"] as const
const modes = [
  { value: "fit", label: "Fit" },
  { value: "320", label: "320 px" },
] as const
const option = (value: string) => ({
  value,
  label: value.charAt(0).toUpperCase() + value.slice(1),
})

export function ComponentPreview({
  group,
  name,
  source,
}: {
  group: keyof typeof demos
  name: string
  source: string
}) {
  const [width, setWidth] = useState("fit")
  const [controls, setControls] = useState<DemoControls>({
    variant: "primary",
    size: "md",
    loading: false,
    disabled: false,
  })
  const id = useId()
  const Demo = demos[group]
  const hasControls = name === "button"
  return (
    <Tabs defaultValue="preview" className="ds-preview">
      <div className="ds-preview-head">
        <TabsList aria-label="Example view">
          <TabsTrigger value="preview">Preview</TabsTrigger>
          <TabsTrigger value="code">Code</TabsTrigger>
        </TabsList>
        <SegmentedControl
          options={modes}
          label="Preview width"
          value={width}
          onValueChange={setWidth}
        />
      </div>
      <TabsContent value="preview" className="ds-preview-tab">
        <div className="ds-stage">
          <div className="ds-stage-frame" data-width={width} data-name={name}>
            <Demo name={name} controls={controls} />
          </div>
        </div>
        {hasControls && (
          <div
            className="ds-preview-controls"
            aria-label="Button preview controls"
          >
            <SelectField
              options={variants.map(option)}
              label="Button variant"
              value={controls.variant}
              onValueChange={(value) =>
                setControls({
                  ...controls,
                  variant: value as DemoControls["variant"],
                })
              }
            />
            <SelectField
              options={sizes.map(option)}
              label="Button size"
              value={controls.size}
              onValueChange={(value) =>
                setControls({
                  ...controls,
                  size: value as DemoControls["size"],
                })
              }
            />
            <Label className="ds-preview-switch" htmlFor={`${id}-disabled`}>
              <Switch
                id={`${id}-disabled`}
                checked={controls.disabled}
                onCheckedChange={(disabled) =>
                  setControls({ ...controls, disabled })
                }
              />{" "}
              Disabled
            </Label>
            <Label className="ds-preview-switch" htmlFor={`${id}-loading`}>
              <Switch
                id={`${id}-loading`}
                checked={controls.loading}
                onCheckedChange={(loading) =>
                  setControls({ ...controls, loading })
                }
              />{" "}
              Loading
            </Label>
          </div>
        )}
      </TabsContent>
      <TabsContent value="code" className="ds-preview-tab">
        <SourceCode code={source} filename="example.tsx" language="tsx" />
      </TabsContent>
    </Tabs>
  )
}

const colorTokens = [
  ["Canvas", "--background"],
  ["Layout", "--layout"],
  ["Recessed", "--surface-recessed"],
  ["Frame shell", "--surface-shell"],
  ["Surface", "--surface"],
  ["Elevated", "--surface-elevated"],
  ["Outer border", "--border-outer"],
  ["Inner border", "--border-inner"],
  ["Edge highlight", "--edge-highlight"],
  ["Primary action", "--primary"],
  ["Selected surface", "--brand-surface"],
  ["Focus ring", "--ring"],
  ["Foreground", "--foreground"],
  ["Secondary text", "--text-secondary"],
  ["Success", "--success"],
  ["Warning", "--warning"],
  ["Destructive", "--destructive"],
  ["Information", "--info"],
] as const

export function SolidBevelPreview() {
  const choices = [
    { value: "preview", label: "Preview" },
    { value: "production", label: "Production" },
  ]
  return (
    <section
      className="ds-bevel-showcase"
      aria-labelledby="ds-bevel-showcase-title"
    >
      <h2 id="ds-bevel-showcase-title">Solid Bevel surfaces</h2>
      <div className="ds-bevel-grid">
        {(["dark", "light"] as const).map((theme) => (
          <Surface
            as="section"
            data-theme-scope=""
            data-theme={theme}
            key={theme}
            className="ds-bevel-scope"
            aria-label={
              theme === "dark"
                ? "Dark surface preview"
                : "Light surface preview"
            }
          >
            <h3>{theme === "dark" ? "Dark" : "Light"}</h3>
            <Surface variant="raised" className="ds-bevel-example">
              Raised surface
            </Surface>
            <Surface variant="inset" className="ds-bevel-example">
              Recessed surface
            </Surface>
            <Surface variant="elevated" className="ds-bevel-example">
              Elevated surface
            </Surface>
            <BevelFrame depth="medium" innerClassName="ds-bevel-example">
              Framed surface
            </BevelFrame>
            <Input
              placeholder="Search this project"
              aria-label={theme + " sample input"}
            />
            <div className="ds-bevel-controls">
              {(["sm", "md", "lg"] as const).map((size) => (
                <SelectField
                  key={size}
                  size={size}
                  label={theme + " " + size + " sample"}
                  options={choices}
                  defaultValue="preview"
                />
              ))}
            </div>
            <div className="ds-bevel-controls">
              <Button size="sm" variant="secondary">
                Compact
              </Button>
              <Button>Standard</Button>
              <Button size="lg" variant="outline">
                Large
              </Button>
              <Button disabled>Disabled</Button>
            </div>
          </Surface>
        ))}
      </div>
    </section>
  )
}

function Overview() {
  const [selected, setSelected] = useState("preview")
  return (
    <div className="ds-overview">
      <Card className="ds-overview-controls">
        <CardContent>
          <div className="ds-overview-title">
            <Icon name="settings" size={18} />
            <Text variant="card" as="h3">
              Preview settings
            </Text>
          </div>
          <Stack gap={12}>
            <Stack gap={4}>
              <Label htmlFor="overview-environment">Environment</Label>
              <SelectField
                id="overview-environment"
                label="Environment"
                value={selected}
                onValueChange={setSelected}
                options={[
                  { value: "development", label: "Development" },
                  { value: "preview", label: "Preview" },
                  { value: "production", label: "Production" },
                ]}
              />
              <FieldDescription>
                Choose where this example will run.
              </FieldDescription>
            </Stack>
            <div className="ds-overview-actions">
              <Button
                onClick={() =>
                  toast.success("Preferences saved", {
                    description: `Environment: ${selected}`,
                  })
                }
              >
                Save preferences
              </Button>
              <AlertDialog
                title="Reset preferences?"
                description="The environment will return to Preview."
                confirmLabel="Reset preferences"
                destructive
                trigger={<Button variant="outline">Reset</Button>}
                onConfirm={() => {
                  setSelected("preview")
                  toast.info("Preferences reset")
                }}
              />
            </div>
          </Stack>
        </CardContent>
      </Card>
      <div className="ds-overview-companion">
        <TerminalContainer output={"$ pnpm dev\n✓ Ready to compile"} />
        <Card>
          <CardContent>
            <div className="ds-overview-progress">
              <Text variant="small">Learning progress</Text>
              <InlineCode>65%</InlineCode>
            </div>
            <Progress label="Example learning progress" value={65} />
          </CardContent>
        </Card>
        <div className="ds-overview-status">
          <StatusIndicator status="success">Operational</StatusIndicator>
          <Badge>Example values</Badge>
        </div>
      </div>
    </div>
  )
}

export function FoundationPreview({
  kind,
}: {
  kind: "overview" | "colors" | "typography" | "spacing" | "accessibility"
}) {
  if (kind === "overview") return <Overview />
  if (kind === "colors")
    return (
      <div className="ds-swatches">
        {colorTokens.map(([label, token]) => (
          <Card key={token}>
            <div
              className="ds-swatch"
              style={{ background: `var(${token})` }}
            />
            <CardContent>
              <strong>{label}</strong>
              <br />
              <InlineCode>{token}</InlineCode>
            </CardContent>
          </Card>
        ))}
      </div>
    )
  if (kind === "typography")
    return (
      <Card>
        <CardContent>
          <Stack gap={12}>
            {(
              [
                "display",
                "page",
                "section",
                "subsection",
                "card",
                "body",
                "small",
                "meta",
                "caption",
                "label",
                "mono",
              ] as const
            ).map((variant) => (
              <Text variant={variant} as="span" key={variant}>
                {variant.charAt(0).toUpperCase() + variant.slice(1)} text
              </Text>
            ))}
          </Stack>
        </CardContent>
      </Card>
    )
  if (kind === "spacing")
    return (
      <Card>
        <CardContent>
          <Stack>
            {[4, 8, 12, 16, 20, 24, 32, 40, 48, 64].map((size) => (
              <div className="ds-spacing-example" key={size}>
                <InlineCode>{size}px</InlineCode>
                <span style={{ inlineSize: size * 2 }} />
              </div>
            ))}
          </Stack>
        </CardContent>
      </Card>
    )
  return (
    <Stack>
      <Callout variant="information" title="Try the keyboard">
        Tab to the button, use Space to open the dialog, and press Escape to
        close it. Focus returns to the button.
      </Callout>
      <AlertDialog
        title="Keyboard focus example"
        description="This interaction demonstrates the modal’s focus handling."
        trigger={<Button variant="outline">Test keyboard focus</Button>}
        onConfirm={() => toast.success("Keyboard example complete")}
      />
      <CopyButton
        value="Visible focus is required."
        label="Copy focus guideline"
      />
    </Stack>
  )
}
