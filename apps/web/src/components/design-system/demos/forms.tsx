"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import * as UI from "@rabit/ui"

import { Icon } from "@rabit/ui/icons"

import * as React from "react"

import type { DemoProps } from "../demo-types"
import type { ComponentType } from "react"
import { useForm } from "react-hook-form"
import { z } from "zod"

function InputExample() {
  return (
    <>
      <UI.Input aria-label="Project name" placeholder="rabit-ui" />
    </>
  )
}

function SearchInputExample() {
  return (
    <>
      <UI.SearchInput
        aria-label="Search components"
        placeholder="Search components"
        shortcut="Ctrl K"
      />
    </>
  )
}

function PasswordInputExample() {
  return (
    <>
      <UI.PasswordInput
        aria-label="Password"
        placeholder="Enter a password"
        autoComplete="new-password"
      />
    </>
  )
}

function NumberInputExample() {
  return (
    <>
      <UI.NumberInput
        aria-label="Maximum results"
        min={1}
        max={100}
        step={1}
        defaultValue={25}
      />
    </>
  )
}

function TextareaExample() {
  return (
    <>
      <UI.Textarea
        aria-label="Release note"
        placeholder="Describe the change…"
        maxLength={360}
        showCount
      />
    </>
  )
}

function LabelExample() {
  return (
    <>
      <UI.Stack gap={4}>
        <UI.Label htmlFor="label-demo">Workspace name</UI.Label>
        <UI.Input id="label-demo" placeholder="rabit" />
      </UI.Stack>
    </>
  )
}

function CheckboxExample() {
  return (
    <>
      <label className="ui-choice">
        <UI.Checkbox defaultChecked /> Include examples
      </label>
    </>
  )
}

function RadioGroupExample() {
  return (
    <>
      <UI.RadioGroup
        aria-label="Example environment"
        name="environment"
        defaultValue="preview"
        options={[
          { value: "preview", label: "Preview" },
          { value: "production", label: "Production" },
        ]}
      />
    </>
  )
}

function SwitchExample() {
  return (
    <>
      <label className="ui-choice">
        <UI.Switch defaultChecked /> Show line numbers
      </label>
    </>
  )
}

function SelectExample() {
  const [environment, setEnvironment] = React.useState("")
  return (
    <>
      <UI.SelectField
        label="Environment"
        placeholder="Select an environment"
        options={[
          { value: "development", label: "Development" },
          { value: "preview", label: "Preview" },
          { value: "production", label: "Production" },
        ]}
        value={environment}
        onValueChange={setEnvironment}
      />
      <UI.FieldDescription>
        Selected environment: {environment || "None"}
      </UI.FieldDescription>
      <div className="flex flex-wrap items-center gap-3">
        <UI.SelectField
          label="Compact view"
          size="sm"
          options={[
            { value: "list", label: "List" },
            { value: "grid", label: "Grid" },
          ]}
          defaultValue="list"
        />
        <UI.SelectField
          label="Large sort order"
          size="lg"
          options={[
            { value: "newest", label: "Newest first" },
            { value: "oldest", label: "Oldest first" },
          ]}
          defaultValue="newest"
        />
      </div>
    </>
  )
}

function NativeSelectExample() {
  return (
    <>
      <UI.NativeSelect aria-label="Sort direction" defaultValue="ascending">
        <option value="ascending">Ascending</option>
        <option value="descending">Descending</option>
      </UI.NativeSelect>
    </>
  )
}

function ComboboxExample() {
  return (
    <>
      <UI.Combobox
        label="Framework"
        placeholder="Choose a framework"
        options={[
          { value: "next", label: "Next.js" },
          { value: "react", label: "React" },
          { value: "astro", label: "Astro" },
        ]}
        onValueChange={(value) => UI.toast.info(value + " selected")}
      />
    </>
  )
}

function MultiSelectExample() {
  return (
    <>
      <UI.MultiSelect
        label="Topics"
        placeholder="Choose topics"
        options={[
          { value: "typescript", label: "TypeScript" },
          { value: "css", label: "CSS" },
          { value: "react", label: "React" },
        ]}
        defaultValue={["typescript"]}
      />
    </>
  )
}

function SliderExample() {
  const [volume, setVolume] = React.useState([65])
  return (
    <>
      <UI.Stack gap={8}>
        <UI.Slider label="Volume" value={volume} onValueChange={setVolume} />
        <UI.FieldDescription>Volume: {volume[0]}%</UI.FieldDescription>
      </UI.Stack>
    </>
  )
}

function OTPInputExample() {
  return (
    <>
      <UI.OTPInput aria-label="Six-digit code" maxLength={6} />
    </>
  )
}

const componentNameSchema = z.object({
  name: z
    .string()
    .trim()
    .regex(/^[A-Z][A-Za-z0-9]*$/, "Enter a PascalCase component name."),
})

function FormFieldExample() {
  const form = useForm({
    resolver: zodResolver(componentNameSchema),
    defaultValues: { name: "" },
  })

  return (
    <form
      noValidate
      onSubmit={form.handleSubmit(({ name }) =>
        UI.toast.success(name + " is valid"),
      )}
    >
      <UI.Stack>
        <UI.FormField
          id="component-name"
          label="Component name"
          description="Use PascalCase."
          error={form.formState.errors.name?.message}
          required
        >
          {(field) => (
            <UI.Input
              {...field}
              {...form.register("name")}
              placeholder="NavigationItem"
            />
          )}
        </UI.FormField>
        <UI.Button type="submit">Validate name</UI.Button>
      </UI.Stack>
    </form>
  )
}

function FieldDescriptionExample() {
  return (
    <>
      <UI.Stack gap={4}>
        <UI.Input
          aria-label="Workspace slug"
          aria-describedby="slug-help"
          defaultValue="rabit"
        />
        <UI.FieldDescription id="slug-help">
          Use lowercase letters and dashes.
        </UI.FieldDescription>
      </UI.Stack>
    </>
  )
}

function FieldErrorExample() {
  return (
    <>
      <UI.Stack gap={4}>
        <UI.Input
          aria-label="Branch name"
          aria-invalid="true"
          aria-describedby="branch-error"
        />
        <UI.FieldError id="branch-error">Enter a branch name.</UI.FieldError>
      </UI.Stack>
    </>
  )
}

function InputGroupExample() {
  return (
    <>
      <UI.InputGroup
        leading={<Icon name="code" size={16} />}
        trailing={<UI.InlineCode>ms</UI.InlineCode>}
      >
        <UI.NumberInput
          aria-label="Timeout in milliseconds"
          defaultValue={500}
          min={0}
        />
      </UI.InputGroup>
    </>
  )
}

const demos: Record<string, ComponentType<DemoProps>> = {
  input: InputExample,
  "search-input": SearchInputExample,
  "password-input": PasswordInputExample,
  "number-input": NumberInputExample,
  textarea: TextareaExample,
  label: LabelExample,
  checkbox: CheckboxExample,
  "radio-group": RadioGroupExample,
  switch: SwitchExample,
  select: SelectExample,
  "native-select": NativeSelectExample,
  combobox: ComboboxExample,
  "multi-select": MultiSelectExample,
  slider: SliderExample,
  "otp-input": OTPInputExample,
  "form-field": FormFieldExample,
  "field-description": FieldDescriptionExample,
  "field-error": FieldErrorExample,
  "input-group": InputGroupExample,
}

export default function CategoryDemo(props: DemoProps) {
  const Demo = demos[props.name]
  return Demo ? <Demo {...props} /> : null
}
