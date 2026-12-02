// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import {
  BoundField,
  FormErrorSummary,
  useFormSubmission,
  useRabitForm,
} from "@rabit/foundation/forms"
import { useConfirmation } from "@rabit/foundation/interactions"
import { Input } from "@rabit/ui"
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react"
import { useState } from "react"
import { afterEach, expect, it, vi } from "vitest"
import { z } from "zod"

afterEach(cleanup)

it("validates fields and submits one operation while pending", async () => {
  const schema = z.object({ name: z.string().trim().min(2, "Enter a name") })
  let complete: (() => void) | undefined
  const perform = vi.fn(
    (values: z.infer<typeof schema>) =>
      new Promise<{ ok: true; data: string }>((resolve) => {
        complete = () => resolve({ ok: true, data: values.name })
      }),
  )
  function Example() {
    const form = useRabitForm(schema, { defaultValues: { name: "" } })
    const submission = useFormSubmission({ form, perform })
    return (
      <form aria-label="Example form" onSubmit={submission.submit}>
        <BoundField label="Name" required form={form} name="name">
          {(field, props) => <Input {...field} {...props} />}
        </BoundField>
        <FormErrorSummary messages={[form.formState.errors.name?.message]} />
        <button type="submit">Submit</button>
        <output>{submission.state}</output>
      </form>
    )
  }
  render(<Example />)
  const form = screen.getByRole("form")
  const field = screen.getByRole("textbox", { name: /^Name$/ })
  fireEvent.submit(form)
  expect(await screen.findByRole("alert")).toHaveTextContent("Enter a name")
  await waitFor(() => expect(field).toHaveFocus())
  expect(field).toHaveAttribute("aria-invalid", "true")
  fireEvent.change(field, { target: { value: " Rabit " } })
  fireEvent.submit(form)
  fireEvent.submit(form)
  await waitFor(() => expect(perform).toHaveBeenCalledOnce())
  expect(perform.mock.calls[0]?.[0]).toEqual({ name: "Rabit" })
  await act(async () => complete?.())
  expect(screen.getByText("success")).toBeInTheDocument()
})

it("prevents typed confirmation until the phrase matches and restores focus on cancel", async () => {
  function Example() {
    const { confirm, dialog } = useConfirmation()
    const [accepted, setAccepted] = useState(false)
    return (
      <>
        <button
          onClick={async () =>
            setAccepted(
              await confirm({
                title: "Remove draft?",
                description: "This clears a local draft.",
                confirmLabel: "Remove",
                match: "REMOVE",
                destructive: true,
              }),
            )
          }
        >
          Open confirmation
        </button>
        {accepted && <p>Draft removed</p>}
        {dialog}
      </>
    )
  }
  render(<Example />)
  const open = screen.getByRole("button", { name: "Open confirmation" })
  open.focus()
  fireEvent.click(open)
  expect(screen.getByRole("alertdialog")).toBeInTheDocument()
  expect(screen.getByRole("button", { name: /^Remove$/ })).toBeDisabled()
  fireEvent.click(screen.getByRole("button", { name: "Cancel" }))
  await waitFor(() => expect(open).toHaveFocus())
  expect(screen.queryByText("Draft removed")).toBeNull()
  fireEvent.click(open)
  fireEvent.change(
    screen.getByRole("textbox", { name: "Type REMOVE to confirm" }),
    { target: { value: "REMOVE" } },
  )
  fireEvent.click(screen.getByRole("button", { name: /^Remove$/ }))
  expect(await screen.findByText("Draft removed")).toBeInTheDocument()
})
