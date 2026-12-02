"use client"

import { Button, Callout, Popover, RadioGroup } from "@rabit/ui"
import { useState, type ReactNode } from "react"
import { findGlossaryConcept } from "../knowledge/taxonomy"

export function KnowledgeCheck({
  question,
  choices,
  answer,
  explanation,
}: {
  question: string
  choices: readonly string[]
  answer: number
  explanation?: ReactNode
}) {
  const [selected, setSelected] = useState("")
  const [checked, setChecked] = useState(false)
  const correct = Number(selected) === answer
  return (
    <section className="rc-knowledge">
      <RadioGroup
        name="knowledge-check"
        aria-label={question}
        value={selected}
        onValueChange={(choice) => {
          setSelected(choice)
          setChecked(false)
        }}
        options={choices.map((label, index) => ({
          value: String(index),
          label,
        }))}
      />
      <Button
        size="sm"
        disabled={selected === ""}
        onClick={() => setChecked(true)}
      >
        Check answer
      </Button>
      {checked && (
        <div role="status">
          <Callout
            title={correct ? "Correct" : "Try again"}
            variant={correct ? "success" : "note"}
          >
            {correct
              ? (explanation ?? "You selected the right answer.")
              : "Review the question and choose another answer."}
          </Callout>
        </div>
      )}
    </section>
  )
}

/**
 * Interactive technical terminology lookup supporting keyboard and touch.
 */
export function GlossaryTerm({
  id,
  children,
}: {
  id: string
  children?: ReactNode
}) {
  const [open, setOpen] = useState(false)
  const concept = findGlossaryConcept(id)
  if (!concept) {
    return <span>{children ?? id}</span>
  }

  return (
    <Popover
      open={open}
      onOpenChange={setOpen}
      className="rc-glossary-popover"
      trigger={
        <button
          type="button"
          className="rc-glossary-trigger"
          aria-label={`Definition of ${concept.term}`}
        >
          {children ?? concept.term}
        </button>
      }
    >
      <div className="rc-glossary-card">
        <strong className="rc-glossary-title">{concept.term}</strong>
        <p>{concept.definition}</p>
        {concept.distinction && (
          <p className="rc-glossary-distinction">{concept.distinction}</p>
        )}
        {concept.example && (
          <p className="rc-glossary-example">
            <span>Example:</span> {concept.example}
          </p>
        )}
      </div>
    </Popover>
  )
}
