export interface NoteTemplate {
  id: string
  name: string
  description: string
  defaultTitle: string
  defaultTags: readonly string[]
  bodyMarkdown: string
}

export const noteTemplates: readonly NoteTemplate[] = [
  {
    id: "blank",
    name: "Blank note",
    description: "Clean Markdown canvas for unstructured thoughts.",
    defaultTitle: "Untitled note",
    defaultTags: [],
    bodyMarkdown: "",
  },
  {
    id: "concept-summary",
    name: "Concept summary",
    description: "Distill intuition, invariants, and tradeoffs.",
    defaultTitle: "Concept summary",
    defaultTags: ["concept"],
    bodyMarkdown: `# Concept title

## Core intuition

## Formal definition

## Key invariants

## Common pitfalls

## Related notes
`,
  },
  {
    id: "algorithm-analysis",
    name: "Algorithm analysis",
    description: "Structured template for algorithm design and complexity.",
    defaultTitle: "Algorithm name",
    defaultTags: ["algorithms", "complexity"],
    bodyMarkdown: `# Algorithm name

## Overview

## Problem statement

## Approach

## Implementation

\`\`\`ts
// Reference implementation
\`\`\`

## Time complexity

- Best case: 
- Average case: 
- Worst case: 

## Space complexity

## Edge cases

## Advantages and limitations

## Related concepts

## Revision notes
`,
  },
  {
    id: "data-structure",
    name: "Data structure notes",
    description: "Operations, invariants, memory layout, and trade-offs.",
    defaultTitle: "Data structure notes",
    defaultTags: ["data-structures"],
    bodyMarkdown: `# Data structure name

## Representation & invariants

## Core operations

| Operation | Average | Worst | Notes |
| --- | --- | --- | --- |
| Access | | | |
| Search | | | |
| Insert | | | |
| Delete | | | |

## Memory considerations

## When to use

## Related structures
`,
  },
  {
    id: "system-design",
    name: "System design notes",
    description: "Requirements, capacity estimates, architecture, and bottlenecks.",
    defaultTitle: "System design notes",
    defaultTags: ["system-design"],
    bodyMarkdown: `# System name

## Functional requirements

## Non-functional requirements

## High-level architecture

\`\`\`mermaid
flowchart LR
  Client --> Gateway --> Service --> Store[(Storage)]
\`\`\`

## Data model & partitioning

## Failure modes & resilience

## Tradeoffs
`,
  },
  {
    id: "database-notes",
    name: "Database notes",
    description: "Storage engine behavior, indexing, isolation, and SQL patterns.",
    defaultTitle: "Database notes",
    defaultTags: ["databases"],
    bodyMarkdown: `# Topic

## Storage / execution model

## Indexing & query plans

## Concurrency & isolation

## Practical examples
`,
  },
  {
    id: "interview-prep",
    name: "Interview preparation",
    description: "Pattern recognition, constraints, and follow-up prompts.",
    defaultTitle: "Interview pattern notes",
    defaultTags: ["interview-prep"],
    bodyMarkdown: `# Pattern or topic

## Recognition signals

## Template / invariants

## Complexity budget

## Follow-up variations
`,
  },
  {
    id: "code-review",
    name: "Code review",
    description: "Capture architectural observations and correctness checks.",
    defaultTitle: "Code review notes",
    defaultTags: ["code-review"],
    bodyMarkdown: `# Review subject

## Context

## Strengths

## Risks & correctness checks

## Follow-up items
`,
  },
  {
    id: "research-notes",
    name: "Research notes",
    description: "Paper summary, methodology, findings, and open questions.",
    defaultTitle: "Research notes",
    defaultTags: ["research"],
    bodyMarkdown: `# Paper or article title

## Research question

## Methodology

## Key findings

## Limitations & open questions
`,
  },
  {
    id: "daily-journal",
    name: "Daily learning journal",
    description: "Short daily log of topics studied and next focus.",
    defaultTitle: "Learning journal",
    defaultTags: ["journal"],
    bodyMarkdown: `# Learning log

## Studied today

## Key takeaways

## Blockers / questions

## Next session focus
`,
  },
  {
    id: "revision-checklist",
    name: "Revision checklist",
    description: "Active recall prompts and checkable review items.",
    defaultTitle: "Revision checklist",
    defaultTags: ["revision"],
    bodyMarkdown: `# Revision checklist

## Core recall prompts

- [ ] State the problem and preconditions
- [ ] Derive time and space bounds without notes
- [ ] Walk through edge cases
- [ ] Explain tradeoffs vs alternatives
`,
  },
] as const

export function findNoteTemplate(templateId?: string | null): NoteTemplate {
  const fallback = noteTemplates[0]!
  if (!templateId) return fallback
  return noteTemplates.find((t) => t.id === templateId) ?? fallback
}
