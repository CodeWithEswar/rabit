"use client"

import { copyText } from "@rabit/foundation/browser"
import { Button, Dialog, toast } from "@rabit/ui"
import { Icon } from "@rabit/ui/icons"
import { useState, type RefObject } from "react"

export function PracticeScratchpad({
  open,
  onOpenChange,
  triggerRef,
  questionId,
  questionNumber,
  notes,
  onNoteChange,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  triggerRef: RefObject<HTMLButtonElement | null>
  questionId: string
  questionNumber: number
  notes: Readonly<Record<string, string>>
  onNoteChange: (key: string, text: string) => void
}) {
  const [scope, setScope] = useState<"question" | "session">("question")
  const [clearedNote, setClearedNote] = useState<{
    key: string
    text: string
  }>()
  const key = scope === "question" ? `question:${questionId}` : "session"
  const text = notes[key] ?? ""
  const canUndo = clearedNote?.key === key && text === ""

  async function copyNotes() {
    try {
      await copyText(text)
      toast.success("Notes copied")
    } catch {
      toast.error("Clipboard unavailable")
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      onCloseAutoFocus={(event) => {
        if (!triggerRef.current) return
        event.preventDefault()
        triggerRef.current.focus()
      }}
      title="Scratchpad"
      description="Keep calculations for each question or take notes for the session."
      responsiveSheet
      className="apt-practice-scratch-dialog"
    >
      <div className="apt-practice-scratch-tools">
        <div
          className="apt-practice-scratch-tabs"
          role="group"
          aria-label="Notes scope"
        >
          <Button
            size="sm"
            variant="ghost"
            aria-pressed={scope === "question"}
            onClick={() => setScope("question")}
          >
            Question {questionNumber}
          </Button>
          <Button
            size="sm"
            variant="ghost"
            aria-pressed={scope === "session"}
            onClick={() => setScope("session")}
          >
            Session notes
          </Button>
        </div>
        <div className="apt-practice-actions">
          <Button
            size="sm"
            variant="ghost"
            disabled={!text.trim()}
            onClick={() => void copyNotes()}
          >
            <Icon name="copy" size={16} /> Copy
          </Button>
          <Button
            size="sm"
            variant="ghost"
            disabled={!text && !canUndo}
            onClick={() => {
              if (canUndo) {
                onNoteChange(key, clearedNote.text)
                setClearedNote(undefined)
              } else {
                setClearedNote({ key, text })
                onNoteChange(key, "")
              }
            }}
          >
            {canUndo ? "Undo clear" : "Clear notes"}
          </Button>
        </div>
      </div>
      <textarea
        className="ui-input apt-practice-scratchpad"
        aria-label="Practice scratchpad"
        value={text}
        onChange={(event) => {
          if (clearedNote?.key === key) setClearedNote(undefined)
          onNoteChange(key, event.target.value)
        }}
        placeholder={
          scope === "question"
            ? "Work through this question…"
            : "Write notes for this session…"
        }
        spellCheck={false}
      />
      <div className="apt-practice-scratch-footer">
        <span className="rabit-apt-meta">Available during this session</span>
        <Button size="sm" onClick={() => onOpenChange(false)}>
          Done
        </Button>
      </div>
    </Dialog>
  )
}
