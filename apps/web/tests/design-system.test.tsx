// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"

import {
  Button,
  DisabledTooltip,
  FormField,
  HelpTooltip,
  IconButton,
  Input,
  Loader,
  PasswordInput,
  SettingsCard,
  SettingsCardContent,
  SettingsCardHeader,
  SettingsRow,
  TooltipProvider,
  formatShortcutTokens,
  resolveShortcutDisplay,
} from "@rabit/ui"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, expect, it, vi } from "vitest"

afterEach(cleanup)

it("keeps the button scale and prevents duplicate activation when loading", () => {
  const onClick = vi.fn()
  const { rerender } = render(
    <Button variant="destructive" size="lg" onClick={onClick}>
      Save
    </Button>,
  )
  const button = screen.getByRole("button", { name: "Save" })
  expect(button).toHaveClass("ui-destructive", "ui-lg")
  fireEvent.click(button)
  rerender(
    <Button variant="destructive" size="lg" loading onClick={onClick}>
      Save
    </Button>,
  )
  expect(button).toBeDisabled()
  expect(button).toHaveAttribute("aria-busy", "true")
  expect(button).toHaveClass("ui-lg")
  fireEvent.click(button)
  expect(onClick).toHaveBeenCalledOnce()

  const { container } = render(
    <Button loading loadingText="Saving…">
      Save
    </Button>,
  )
  expect(screen.getByRole("button", { name: "Saving…" })).toBeDisabled()
  expect(container.querySelector(".ui-loader-icon")).not.toBeNull()

  const { container: loaderHost } = render(<Loader size="md" label="Loading" />)
  expect(loaderHost.querySelector('[role="status"]')).toHaveAttribute(
    "aria-label",
    "Loading",
  )
  expect(loaderHost.querySelector(".ui-loader-icon")).not.toBeNull()
})

it("connects an invalid field with both helper text and validation feedback", () => {
  render(
    <FormField
      id="project"
      label="Project"
      description="Use lowercase letters."
      error="Enter a project name."
      required
    >
      {(field) => <Input {...field} />}
    </FormField>,
  )
  const field = screen.getByRole("textbox", { name: "Project" })
  expect(field).toBeRequired()
  expect(field).toBeInvalid()
  expect(field).toHaveAccessibleDescription(
    "Use lowercase letters. Enter a project name.",
  )
})

it("reveals and hides a password while preserving the field value", () => {
  render(
    <PasswordInput
      aria-label="Example password"
      defaultValue="rabit-example"
    />,
  )
  const field = screen.getByLabelText("Example password")
  expect(field).toHaveAttribute("type", "password")
  fireEvent.click(screen.getByRole("button", { name: "Show password" }))
  expect(field).toHaveAttribute("type", "text")
  expect(field).toHaveValue("rabit-example")
  fireEvent.click(screen.getByRole("button", { name: "Hide password" }))
  expect(field).toHaveAttribute("type", "password")
})

it("resolves platform-aware shortcuts, IconButton labels without double title, HelpTooltip popovers, and SettingsRow asChild", () => {
  expect(formatShortcutTokens("mod+K", false)).toEqual(["Ctrl", "K"])
  expect(formatShortcutTokens("mod+K", true)).toEqual(["⌘", "K"])
  expect(resolveShortcutDisplay(undefined, "toggle-sidebar", true)).toBe("⌘ B")
  expect(resolveShortcutDisplay(undefined, "search", false)).toBe("Ctrl K")

  render(
    <TooltipProvider>
      <IconButton
        label="Copy link"
        tooltip={{ label: "Copy link", shortcutId: "search" }}
      >
        <span>Copy</span>
      </IconButton>
      <DisabledTooltip disabled reason="No unsaved changes">
        <Button disabled>Save</Button>
      </DisabledTooltip>
      <HelpTooltip
        title="Username rules"
        description="Use 3-30 lowercase characters."
      />
      <SettingsCard variant="standard">
        <SettingsCardHeader title="Security" description="Account protection" />
        <SettingsCardContent>
          <SettingsRow asChild disclosure label="Security settings">
            <a href="/settings/security" />
          </SettingsRow>
        </SettingsCardContent>
      </SettingsCard>
    </TooltipProvider>,
  )

  const iconBtn = screen.getByRole("button", { name: "Copy link" })
  expect(iconBtn).not.toHaveAttribute("title")

  const disabledWrap = screen.getByRole("button", {
    name: "Save",
  }).parentElement
  expect(disabledWrap).toHaveAttribute("tabindex", "0")

  fireEvent.click(
    screen.getByRole("button", { name: "Help for Username rules" }),
  )
  expect(screen.getByText("Use 3-30 lowercase characters.")).toBeVisible()

  const settingsLink = screen.getByRole("link", { name: /Security settings/i })
  expect(settingsLink).toHaveAttribute("href", "/settings/security")
  expect(
    settingsLink.querySelector(".ui-settings-row-disclosure"),
  ).not.toBeNull()
})
