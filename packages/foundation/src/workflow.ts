export type WorkflowStep<T> = {
  id: string
  title: string
  include?: (values: T) => boolean
  optional?: boolean
  validate?: (values: T, signal?: AbortSignal) => boolean | Promise<boolean>
}

export function workflowSteps<T>(steps: readonly WorkflowStep<T>[], values: T) {
  return steps.filter((step) => step.include?.(values) ?? true)
}

export async function advanceWorkflow<T>(
  steps: readonly WorkflowStep<T>[],
  current: string,
  values: T,
  options: { skip?: boolean; signal?: AbortSignal } = {},
): Promise<
  { status: "next"; id: string } | { status: "invalid" | "complete" }
> {
  const available = workflowSteps(steps, values)
  const index = available.findIndex((step) => step.id === current)
  const step = available[index]
  if (!step || (options.skip && !step.optional)) return { status: "invalid" }
  options.signal?.throwIfAborted()
  const valid =
    options.skip || (await step.validate?.(values, options.signal)) !== false
  options.signal?.throwIfAborted()
  if (!valid) return { status: "invalid" }
  const next = available[index + 1]
  return next ? { status: "next", id: next.id } : { status: "complete" }
}
