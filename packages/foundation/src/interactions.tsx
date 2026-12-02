"use client"

import {
  AlertDialog,
  Button,
  CommandDialog,
  CommandGroup,
  CommandItem,
  Input,
  toast,
} from "@rabit/ui"
import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type ReactNode,
} from "react"
import {
  commandRegistry,
  isEditableTarget,
  shortcutLabel,
  type Command,
  type CommandContext,
} from "./commands"

export type Confirmation = {
  title: string
  description: string
  confirmLabel?: string
  destructive?: boolean
  match?: string
}

export function useConfirmation() {
  const pending = useRef<{
    resolve: (value: boolean) => void
    focus: HTMLElement | null
  }>(null)
  const [request, setRequest] = useState<Confirmation>()
  const [typed, setTyped] = useState("")
  const id = useId()
  useEffect(
    () => () => {
      pending.current?.resolve(false)
      pending.current = null
    },
    [],
  )

  const confirm = useCallback((options: Confirmation) => {
    if (pending.current) return Promise.resolve(false)
    setTyped("")
    setRequest(options)
    return new Promise<boolean>((resolve) => {
      pending.current = {
        resolve,
        focus:
          document.activeElement instanceof HTMLElement
            ? document.activeElement
            : null,
      }
    })
  }, [])

  function finish(accepted: boolean) {
    const current = pending.current
    if (!current) return
    pending.current = null
    setRequest(undefined)
    current.resolve(accepted)
    requestAnimationFrame(() => {
      if (current.focus?.isConnected)
        current.focus.focus({ preventScroll: true })
    })
  }

  return {
    confirm,
    dialog: request && (
      <AlertDialog
        open
        title={request.title}
        description={request.description}
        confirmLabel={request.confirmLabel}
        confirmDisabled={request.match !== undefined && typed !== request.match}
        destructive={request.destructive}
        onOpenChange={(open) => {
          if (!open) finish(false)
        }}
        onConfirm={() =>
          finish(request.match === undefined || typed === request.match)
        }
      >
        {request.match !== undefined && (
          <div className="foundation-confirm-field">
            <label htmlFor={id}>Type {request.match} to confirm</label>
            <Input
              id={id}
              value={typed}
              autoComplete="off"
              onChange={(event) => setTyped(event.target.value)}
            />
          </div>
        )}
      </AlertDialog>
    ),
  }
}

type Notice = {
  id: string
  title: string
  status: "success" | "error" | "warning" | "info" | "loading"
  description?: ReactNode
  progress?: number
  persistent?: boolean
  duration?: number
  action?: { label: string; run: () => void }
}

export function notify({
  id,
  title,
  status,
  description,
  progress,
  persistent,
  duration,
  action,
}: Notice) {
  return toast[status](title, {
    id,
    description:
      progress === undefined ? (
        description
      ) : (
        <div className="foundation-notice-progress">
          {description}
          <progress
            aria-label="Operation progress"
            max={1}
            value={Math.max(0, Math.min(1, progress))}
          />
        </div>
      ),
    duration: persistent ? Infinity : duration,
    action: action && { label: action.label, onClick: action.run },
  })
}

export function CommandPalette({
  registry,
  context,
  recent,
  onExecuted,
}: {
  registry: ReturnType<typeof commandRegistry>
  context: CommandContext
  recent?: readonly string[]
  onExecuted?: (id: string) => void
}) {
  const [open, setOpen] = useState(false)
  const [mac, setMac] = useState(false)
  const run = useCallback(
    async (id: string) => {
      try {
        if (await registry.execute(id, context)) onExecuted?.(id)
      } catch {
        notify({
          id: "command-error",
          title: "The command could not be completed.",
          status: "error",
        })
      }
    },
    [registry, context, onExecuted],
  )
  useEffect(() => {
    const platform = /Mac|iPhone|iPad/.test(navigator.platform)
    function keydown(event: KeyboardEvent) {
      if (event.defaultPrevented || event.repeat || event.isComposing) return
      if (
        !open &&
        !document.querySelector(
          '[aria-modal="true"], [role="alertdialog"], [role="dialog"][data-state="open"]',
        )
      ) {
        const key = event.key.toLowerCase()
        if (
          (platform ? event.metaKey : event.ctrlKey) &&
          key === "k" &&
          event.shiftKey &&
          !event.altKey &&
          !isEditableTarget(event.target)
        ) {
          event.preventDefault()
          setMac(platform)
          setOpen(true)
          return
        }
        const command = registry.shortcut(event, context, platform)
        if (command) {
          event.preventDefault()
          void run(command.id)
        }
      }
    }
    window.addEventListener("keydown", keydown)
    return () => window.removeEventListener("keydown", keydown)
  }, [registry, context, open, run])

  const groups = new Map<string, Command[]>()
  const recentOrder = new Map(recent?.map((id, index) => [id, index]))
  const rank = (id: string) => recentOrder.get(id) ?? Number.MAX_SAFE_INTEGER
  const commands = registry
    .available(context)
    .sort((a, b) => rank(a.id) - rank(b.id))
  for (const command of commands) {
    const group = recentOrder.has(command.id)
      ? "Recently used"
      : command.category
    groups.set(group, [...(groups.get(group) ?? []), command])
  }
  return (
    <CommandDialog
      title="Commands"
      open={open}
      onOpenChange={(next) => {
        if (next) setMac(/Mac|iPhone|iPad/.test(navigator.platform))
        setOpen(next)
      }}
      trigger={
        <Button variant="secondary" size="sm">
          Commands
        </Button>
      }
    >
      {[...groups].map(([label, items]) => (
        <CommandGroup key={label} heading={label}>
          {items.map((command) => (
            <CommandItem
              key={command.id}
              value={command.id}
              keywords={[command.title, command.description ?? ""]}
              onSelect={() => {
                setOpen(false)
                void run(command.id)
              }}
            >
              <span>
                <strong>{command.title}</strong>
                {command.description && <small>{command.description}</small>}
              </span>
              {command.shortcut && (
                <kbd>{shortcutLabel(command.shortcut, mac)}</kbd>
              )}
            </CommandItem>
          ))}
        </CommandGroup>
      ))}
    </CommandDialog>
  )
}
