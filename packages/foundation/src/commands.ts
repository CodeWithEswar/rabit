import { authorize, operationId, type Actor } from "./contracts"

export type Shortcut = {
  key: string
  mod?: boolean
  shift?: boolean
  alt?: boolean
  editable?: boolean
}
export type CommandContext = { scope: string; actor?: Actor | null }
export type Command = {
  id: string
  title: string
  category: string
  description?: string
  scope?: string
  capability?: string
  shortcut?: Shortcut
  available?: (context: CommandContext) => boolean
  execute: (context: CommandContext) => void | Promise<void>
}

const bindingKey = ({ key, mod, shift, alt }: Shortcut) =>
  [key.toLowerCase(), !!mod, !!shift, !!alt].join(":")

export function isEditableTarget(target: EventTarget | null) {
  return (
    typeof Element !== "undefined" &&
    target instanceof Element &&
    !!target.closest(
      "input, textarea, select, [role='textbox'], [contenteditable]:not([contenteditable='false'])",
    )
  )
}

export function commandRegistry(initial: readonly Command[] = []) {
  const items = new Map<string, Command>()
  function register(command: Command) {
    if (!operationId.safeParse(command.id).success || items.has(command.id))
      throw new Error("Invalid or duplicate command identifier")
    if (command.shortcut) {
      for (const existing of items.values()) {
        if (
          existing.shortcut &&
          (!existing.scope ||
            !command.scope ||
            existing.scope === command.scope) &&
          bindingKey(existing.shortcut) === bindingKey(command.shortcut)
        )
          throw new Error("Conflicting keyboard shortcut")
      }
    }
    items.set(command.id, command)
    return () => {
      if (items.get(command.id) === command) items.delete(command.id)
    }
  }
  initial.forEach(register)

  function available(context: CommandContext) {
    return [...items.values()].filter(
      (command) =>
        (!command.scope || command.scope === context.scope) &&
        (!command.capability ||
          authorize(context.actor ?? null, command.capability).allowed) &&
        (command.available?.(context) ?? true),
    )
  }

  function shortcut(
    event: KeyboardEvent,
    context: CommandContext,
    mac: boolean,
  ) {
    if (
      event.defaultPrevented ||
      event.repeat ||
      event.isComposing ||
      event.key === "Process"
    )
      return
    const editable = isEditableTarget(event.target)
    return available(context).find(
      ({ shortcut }) =>
        shortcut &&
        (!editable || shortcut.editable) &&
        !((mac && event.ctrlKey) || (!mac && event.metaKey)) &&
        bindingKey(shortcut) ===
          bindingKey({
            key: event.key,
            mod: mac ? event.metaKey : event.ctrlKey,
            shift: event.shiftKey,
            alt: event.altKey,
          }),
    )
  }

  return {
    register,
    available,
    shortcut,
    async execute(id: string, context: CommandContext) {
      const command = available(context).find((item) => item.id === id)
      if (!command) return false
      await command.execute(context)
      return true
    },
  }
}

export function shortcutLabel(shortcut: Shortcut, mac: boolean) {
  return [
    ...(shortcut.mod ? [mac ? "⌘" : "Ctrl"] : []),
    ...(shortcut.alt ? [mac ? "Option" : "Alt"] : []),
    ...(shortcut.shift ? ["Shift"] : []),
    shortcut.key.length === 1 ? shortcut.key.toUpperCase() : shortcut.key,
  ].join(" + ")
}
