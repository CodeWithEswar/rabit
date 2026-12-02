"use client"

import { appError } from "@rabit/foundation/contracts"
import {
  BoundField,
  FormErrorSummary,
  StepProgress,
  useDraftAutosave,
  useFormSubmission,
  useRabitForm,
} from "@rabit/foundation/forms"
import { notify, useConfirmation } from "@rabit/foundation/interactions"
import { versionedStore } from "@rabit/foundation/storage"
import {
  advanceWorkflow,
  workflowSteps,
  type WorkflowStep,
} from "@rabit/foundation/workflow"
import {
  Button,
  Checkbox,
  Input,
  Label,
  SelectField,
  Textarea,
} from "@rabit/ui"
import { useEffect, useId, useState, useSyncExternalStore } from "react"
import { useController } from "react-hook-form"
import { z } from "zod"
import { studioStorage } from "./studio-state"

const types = [
  { value: "accessibility", label: "Accessibility" },
  { value: "appearance", label: "Appearance" },
  { value: "behavior", label: "Behavior" },
]
const draftSchema = z.object({
  title: z.string().max(80),
  category: z.enum(["accessibility", "appearance", "behavior"]),
  includeNotes: z.boolean(),
  notes: z.string().max(500),
})
const reviewSchema = draftSchema
  .extend({
    title: z
      .string()
      .trim()
      .min(3, "Enter at least 3 characters for the title.")
      .max(80),
  })
  .refine((value) => !value.includeNotes || value.notes.trim().length > 0, {
    path: ["notes"],
    message: "Enter a review note or remove the notes step.",
  })
type Review = z.infer<typeof reviewSchema>
const defaults: Review = {
  title: "",
  category: "appearance",
  includeNotes: false,
  notes: "",
}
const draft = versionedStore({
  storage: studioStorage,
  key: "rabit-foundation-review-draft",
  version: 1,
  schema: draftSchema,
  defaults,
})
const recordKey = "rabit-foundation-last-review"
const record = versionedStore({
  storage: studioStorage,
  key: recordKey,
  version: 1,
  schema: z
    .object({ review: reviewSchema, savedAt: z.iso.datetime() })
    .nullable(),
  defaults: null,
})

export function FormPreview() {
  const form = useRabitForm(reviewSchema, {
    defaultValues: defaults,
    mode: "onChange",
  })
  const [step, setStep] = useState("details")
  const { field: notesToggle } = useController({
    control: form.control,
    name: "includeNotes",
  })
  const includeNotes = notesToggle.value
  const notesToggleId = useId()
  const [moving, setMoving] = useState(false)
  const [storageNote, setStorageNote] = useState("")
  const snapshot = useSyncExternalStore(
    record.subscribe,
    () => studioStorage.read(recordKey),
    () => null,
  )
  const saved = snapshot ? record.read().value : null
  const confirmation = useConfirmation()
  const { reset, trigger } = form
  useEffect(() => {
    const previous = draft.read()
    if (previous.status === "saved") reset(previous.value)
  }, [reset])
  const steps: readonly WorkflowStep<Review>[] = [
    {
      id: "details",
      title: "Details",
      validate: () => trigger(["title", "category"], { shouldFocus: true }),
    },
    {
      id: "notes",
      title: "Notes",
      include: (value) => value.includeNotes,
      validate: () => trigger("notes", { shouldFocus: true }),
    },
    { id: "review", title: "Review" },
  ]
  const visible = workflowSteps(steps, { ...form.getValues(), includeNotes })
  const current = visible.find((item) => item.id === step) ?? visible[0]!
  const position = visible.indexOf(current)
  const submission = useFormSubmission({
    form,
    fieldNames: ["title", "category", "notes"],
    async perform(values, signal) {
      signal.throwIfAborted()
      const checked = reviewSchema.safeParse(values)
      if (!checked.success)
        return { ok: false, error: appError("VALIDATION_ERROR") }
      const item = { review: checked.data, savedAt: new Date().toISOString() }
      const saved = record.write(item)
      if (!saved.persisted)
        return { ok: false, error: appError("STORAGE_ERROR") }
      return { ok: true, data: item }
    },
    onSuccess() {
      draft.reset()
      setStorageNote("")
      notify({
        id: "foundation-review",
        status: "success",
        title: "Review saved on this device",
      })
    },
  })
  useDraftAutosave(
    form,
    ({ title, category, includeNotes, notes }) => ({
      title,
      category,
      includeNotes,
      notes,
    }),
    (value) => {
      if (!value.title && !value.notes) {
        draft.reset()
        setStorageNote("")
        return
      }
      setStorageNote(
        draft.write(value).persisted
          ? "Draft saved on this device"
          : "Draft available in this tab",
      )
    },
    () => setStorageNote("Draft storage is unavailable"),
    submission.state === "success" || submission.pending,
  )

  async function next() {
    if (moving) return
    setMoving(true)
    try {
      const result = await advanceWorkflow(steps, current.id, form.getValues())
      if (result.status === "next") setStep(result.id)
    } finally {
      setMoving(false)
    }
  }
  const { errors, isDirty } = form.formState
  return (
    <>
      <div className="foundation-panel-heading">
        <h2>Record an asset review</h2>
        <p>
          Write and save a review to this browser. The draft contains only the
          fields shown here.
        </p>
      </div>
      <StepProgress steps={visible} current={current.id} />
      <form
        noValidate
        className="foundation-form"
        onSubmit={(event) => {
          if (current.id === "review") submission.submit(event)
          else {
            event.preventDefault()
            void next()
          }
        }}
      >
        {current.id === "details" && (
          <>
            <BoundField form={form} name="title" label="Review title" required>
              {(field, attributes) => (
                <Input
                  {...field}
                  {...attributes}
                  maxLength={80}
                  placeholder="Check mascot contrast"
                />
              )}
            </BoundField>
            <BoundField form={form} name="category" label="Review category">
              {(field, attributes) => (
                <SelectField
                  {...attributes}
                  label="Review category"
                  options={types}
                  value={field.value}
                  valueLabel={
                    types.find((item) => item.value === field.value)?.label
                  }
                  onValueChange={field.onChange}
                />
              )}
            </BoundField>
            <div className="foundation-inline">
              <Checkbox
                id={notesToggleId}
                checked={includeNotes}
                onBlur={notesToggle.onBlur}
                onCheckedChange={(value) =>
                  notesToggle.onChange(value === true)
                }
              />
              <Label htmlFor={notesToggleId}>Include a notes step</Label>
            </div>
          </>
        )}
        {current.id === "notes" && (
          <BoundField
            form={form}
            name="notes"
            label="Review notes"
            description="Up to 500 characters."
            required
          >
            {(field, attributes) => (
              <Textarea {...field} {...attributes} rows={4} maxLength={500} />
            )}
          </BoundField>
        )}
        {current.id === "review" && (
          <dl className="foundation-review">
            <div>
              <dt>Title</dt>
              <dd>{form.getValues("title")}</dd>
            </div>
            <div>
              <dt>Category</dt>
              <dd>
                {
                  types.find(
                    (item) => item.value === form.getValues("category"),
                  )?.label
                }
              </dd>
            </div>
            {includeNotes && (
              <div>
                <dt>Notes</dt>
                <dd>{form.getValues("notes")}</dd>
              </div>
            )}
          </dl>
        )}
        <FormErrorSummary
          messages={[
            errors.title?.message,
            errors.category?.message,
            errors.notes?.message,
            errors.root?.message,
          ]}
        />
        <div className="foundation-inline">
          {position > 0 && (
            <Button
              variant="ghost"
              disabled={submission.pending}
              onClick={() => setStep(visible[position - 1]?.id ?? "details")}
            >
              Back
            </Button>
          )}
          <Button type="submit" loading={moving || submission.pending}>
            {current.id === "review" ? "Save review" : "Continue"}
          </Button>
          {submission.pending && (
            <Button variant="ghost" onClick={submission.cancel}>
              Cancel submission
            </Button>
          )}
          {isDirty && (
            <Button
              variant="ghost"
              disabled={submission.pending}
              onClick={async () => {
                if (
                  await confirmation.confirm({
                    title: "Clear this review draft?",
                    description:
                      "The unsaved fields will be cleared from this browser.",
                    confirmLabel: "Clear draft",
                    destructive: true,
                  })
                ) {
                  reset(defaults)
                  setStep("details")
                  draft.reset()
                }
              }}
            >
              Clear draft
            </Button>
          )}
        </div>
        <p className="foundation-muted" role="status">
          {storageNote}
        </p>
      </form>
      {saved && (
        <p className="foundation-last-record">
          Last saved review <strong>{saved.review.title}</strong>
        </p>
      )}
      {confirmation.dialog}
    </>
  )
}
