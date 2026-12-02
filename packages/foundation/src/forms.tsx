"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { FormField } from "@rabit/ui"
import {
  useEffect,
  useId,
  useRef,
  useState,
  type ComponentProps,
  type FormEvent,
} from "react"
import {
  Controller,
  useForm,
  type ControllerRenderProps,
  type FieldPath,
  type FieldValues,
  type UseFormProps,
  type UseFormReturn,
} from "react-hook-form"
import type { z } from "zod"
import { errorMessages, type ApiResult } from "./contracts"

export type SubmissionState =
  "idle" | "validating" | "submitting" | "success" | "error" | "cancelled"

export function useRabitForm<T extends FieldValues>(
  schema: z.ZodType<T, T>,
  options?: Omit<UseFormProps<T>, "resolver">,
) {
  return useForm({ ...options, resolver: zodResolver(schema) })
}

export function useFormSubmission<T extends FieldValues, R>({
  form,
  perform,
  onSuccess,
  fieldNames = [],
}: {
  form: UseFormReturn<T>
  perform: (values: T, signal: AbortSignal) => Promise<ApiResult<R>>
  onSuccess?: (result: R) => void
  fieldNames?: readonly FieldPath<T>[]
}) {
  const request = useRef<AbortController>(null)
  const [state, setState] = useState<SubmissionState>("idle")
  useEffect(() => () => request.current?.abort(), [])

  function submit(event?: FormEvent<HTMLFormElement>) {
    event?.preventDefault()
    if (request.current) return
    const controller = new AbortController()
    request.current = controller
    form.clearErrors("root")
    setState("validating")
    void form
      .handleSubmit(
        async (values) => {
          if (controller.signal.aborted) return
          setState("submitting")
          const result = await perform(values, controller.signal)
          if (controller.signal.aborted) return
          if (result.ok) {
            setState("success")
            onSuccess?.(result.data)
            return
          }
          if (result.error.code === "CANCELLED") {
            setState("cancelled")
            return
          }
          let first = true
          for (const name of fieldNames) {
            const message = result.error.fieldErrors?.[name]?.[0]
            if (!message) continue
            form.setError(
              name,
              { type: "server", message },
              { shouldFocus: first },
            )
            first = false
          }
          form.setError("root", {
            type: result.error.code,
            message: result.error.message,
          })
          setState("error")
        },
        () => {
          if (!controller.signal.aborted) setState("error")
        },
      )()
      .catch(() => {
        if (controller.signal.aborted) return
        form.setError("root", {
          type: "error",
          message: errorMessages.UNKNOWN_ERROR,
        })
        setState("error")
      })
      .finally(() => {
        if (request.current === controller) request.current = null
      })
  }

  return {
    state,
    pending: state === "validating" || state === "submitting",
    submit,
    cancel() {
      request.current?.abort()
      request.current = null
      setState("cancelled")
    },
  }
}

type FieldAttributes = Parameters<
  ComponentProps<typeof FormField>["children"]
>[0]
export function BoundField<T extends FieldValues, N extends FieldPath<T>>({
  form,
  name,
  label,
  description,
  required,
  children,
}: {
  form: UseFormReturn<T>
  name: N
  label: string
  description?: string
  required?: boolean
  children: (
    field: ControllerRenderProps<T, N>,
    attributes: FieldAttributes,
  ) => React.ReactNode
}) {
  const id = useId()
  return (
    <Controller
      control={form.control}
      name={name}
      render={({ field, fieldState }) => (
        <FormField
          id={id}
          label={label}
          description={description}
          required={required}
          error={fieldState.error?.message}
        >
          {(attributes) => children(field, attributes)}
        </FormField>
      )}
    />
  )
}

export function FormErrorSummary({
  messages,
}: {
  messages: readonly (string | undefined)[]
}) {
  const visible = [...new Set(messages.filter(Boolean))]
  if (!visible.length) return null
  return (
    <div className="foundation-form-errors" role="alert">
      <p>Review these fields</p>
      <ul>
        {visible.map((message) => (
          <li key={message}>{message}</li>
        ))}
      </ul>
    </div>
  )
}

export function useDraftAutosave<T extends FieldValues, Draft>(
  form: UseFormReturn<T>,
  pick: (values: T) => Draft,
  save: (draft: Draft) => void,
  onError: () => void,
  pause = false,
) {
  const config = useRef({ pick, save, onError })
  useEffect(() => {
    config.current = { pick, save, onError }
  }, [pick, save, onError])
  useEffect(() => {
    if (pause) return
    let timer: ReturnType<typeof setTimeout> | undefined
    const unsubscribe = form.subscribe({
      formState: { values: true },
      callback: ({ values }) => {
        clearTimeout(timer)
        timer = setTimeout(() => {
          try {
            config.current.save(config.current.pick(values))
          } catch {
            config.current.onError()
          }
        }, 350)
      },
    })
    return () => {
      unsubscribe()
      clearTimeout(timer)
    }
  }, [form, pause])
}

export function StepProgress({
  steps,
  current,
}: {
  steps: readonly { id: string; title: string }[]
  current: string
}) {
  const position = steps.findIndex((step) => step.id === current)
  return (
    <ol className="foundation-steps" aria-label="Workflow progress">
      {steps.map((step, index) => (
        <li
          key={step.id}
          aria-current={step.id === current ? "step" : undefined}
          data-complete={index < position || undefined}
        >
          <span aria-hidden="true">{index + 1}</span>
          {step.title}
        </li>
      ))}
    </ol>
  )
}
