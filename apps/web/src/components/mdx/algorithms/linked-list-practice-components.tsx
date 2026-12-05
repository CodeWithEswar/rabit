"use client"

import { buildAlgorithmDocMappings } from "@rabit/algorithm-engine"
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  InsetPanel,
  SelectField,
  Stack,
  Text,
} from "@rabit/ui"
import Link from "next/link"
import { useMemo, useState } from "react"
import { getDocsAlgorithmRegistry } from "./helpers"
import { AlgorithmKnowledgeCheck } from "./knowledge-check"
import {
  LINKED_LIST_CODING_EXERCISES,
  LINKED_LIST_INTERVIEW_QUESTIONS,
  LINKED_LIST_KNOWLEDGE_CHECK_BANK,
  type LinkedListExerciseTopic,
  type LinkedListInterviewTopic,
  type LinkedListKnowledgeItem,
} from "./linked-list-practice-bank"
import { PredictionChallenge } from "./prediction-challenge"

const INTERVIEW_TOPICS: readonly {
  value: "all" | LinkedListInterviewTopic
  label: string
}[] = [
  { value: "all", label: `All Topics (${LINKED_LIST_INTERVIEW_QUESTIONS.length})` },
  { value: "fundamentals", label: "Fundamentals (8)" },
  { value: "memory-references", label: "Memory & References (6)" },
  { value: "core-operations", label: "Core Operations (8)" },
  { value: "pointer-algorithms", label: "Pointer Algorithms (10)" },
  { value: "multi-list", label: "Multiple Lists & Advanced (10)" },
]

export function LinkedListInterviewExplorer() {
  const [topic, setTopic] = useState<"all" | LinkedListInterviewTopic>("all")
  const [difficulty, setDifficulty] = useState<"all" | "beginner" | "intermediate" | "advanced">("all")
  const [revealed, setRevealed] = useState<Record<string, boolean>>({})

  const filtered = useMemo(() => {
    return LINKED_LIST_INTERVIEW_QUESTIONS.filter((q) => {
      if (topic !== "all" && q.topic !== topic) return false
      if (difficulty !== "all" && q.difficulty !== difficulty) return false
      return true
    })
  }, [difficulty, topic])

  return (
    <Stack gap={12} data-testid="linked-list-interview-explorer">
      <Card variant="framed">
        <CardHeader>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: "0.5rem",
              width: "100%",
            }}
          >
            <strong style={{ fontSize: "1rem" }}>
              Linked Lists Interview Question Bank ({filtered.length} / {LINKED_LIST_INTERVIEW_QUESTIONS.length})
            </strong>
            <Badge tone="note">Conceptual reasoning &amp; bug traps</Badge>
          </div>
        </CardHeader>
        <CardContent>
          <Stack gap={12}>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
                gap: "0.6rem",
              }}
            >
              <SelectField
                label="Filter by topic"
                value={topic}
                onValueChange={(v) => setTopic(v as "all" | LinkedListInterviewTopic)}
                options={INTERVIEW_TOPICS.map((t) => ({ value: t.value, label: t.label }))}
              />
              <SelectField
                label="Filter by difficulty"
                value={difficulty}
                onValueChange={(v) =>
                  setDifficulty(v as "all" | "beginner" | "intermediate" | "advanced")
                }
                options={[
                  { value: "all", label: "Difficulty: All" },
                  { value: "beginner", label: "Beginner" },
                  { value: "intermediate", label: "Intermediate" },
                  { value: "advanced", label: "Advanced" },
                ]}
              />
            </div>

            <Stack gap={12}>
              {filtered.map((q) => {
                const isOpen = Boolean(revealed[q.id])
                return (
                  <Card key={q.id} variant="framed">
                    <CardContent style={{ padding: "0.9rem" }}>
                      <Stack gap={8}>
                        <div
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "flex-start",
                            gap: "0.5rem",
                            flexWrap: "wrap",
                          }}
                        >
                          <strong style={{ fontSize: "0.94rem", flex: "1 1 260px" }}>
                            {q.prompt}
                          </strong>
                          <div style={{ display: "flex", gap: "0.35rem", flexWrap: "wrap" }}>
                            <Badge tone="note">{q.topic}</Badge>
                            <Badge tone={q.difficulty === "beginner" ? "success" : "warning"}>
                              {q.difficulty}
                            </Badge>
                          </div>
                        </div>

                        <div style={{ display: "flex", gap: "0.45rem", flexWrap: "wrap" }}>
                          <Button
                            size="xs"
                            variant={isOpen ? "primary" : "outline"}
                            onClick={() =>
                              setRevealed((prev) => ({ ...prev, [q.id]: !prev[q.id] }))
                            }
                          >
                            {isOpen ? "Hide answer & common wrong turn" : "Reveal expected reasoning"}
                          </Button>
                          <Button asChild size="xs" variant="ghost">
                            <Link href={q.relatedDocHref}>Review chapter</Link>
                          </Button>
                        </div>

                        {isOpen && (
                          <InsetPanel style={{ padding: "0.75rem" }}>
                            <Stack gap={8}>
                              <Text variant="small" style={{ margin: 0 }}>
                                <strong>Expected reasoning:</strong> {q.expectedReasoning}
                              </Text>
                              <Text
                                variant="caption"
                                style={{ margin: 0, color: "var(--text-secondary)" }}
                              >
                                <strong>Common wrong answer:</strong> {q.commonWrongAnswer}
                              </Text>
                            </Stack>
                          </InsetPanel>
                        )}
                      </Stack>
                    </CardContent>
                  </Card>
                )
              })}
            </Stack>
          </Stack>
        </CardContent>
      </Card>
    </Stack>
  )
}

const EXERCISE_TOPICS: readonly {
  value: "all" | LinkedListExerciseTopic
  label: string
}[] = [
  { value: "all", label: `All Topics (${LINKED_LIST_CODING_EXERCISES.length})` },
  { value: "fundamentals", label: "Fundamentals & Memory (4)" },
  { value: "core-operations", label: "Core Operations (12)" },
  { value: "pointer-algorithms", label: "Pointer Algorithms (6)" },
  { value: "multi-list", label: "Multiple Lists (10)" },
]

export function LinkedListPracticeExplorer() {
  const [topicFilter, setTopicFilter] = useState<"all" | LinkedListExerciseTopic>("all")
  const [diffFilter, setDiffFilter] = useState<"all" | "beginner" | "intermediate" | "advanced">("all")
  const [revealedHints, setRevealedHints] = useState<Record<string, boolean>>({})
  const [revealedSolutions, setRevealedSolutions] = useState<Record<string, boolean>>({})

  const mapById = useMemo(() => {
    const registry = getDocsAlgorithmRegistry()
    return new Map(buildAlgorithmDocMappings(registry, "linked-lists").map((m) => [m.algorithmId, m]))
  }, [])

  const filtered = useMemo(() => {
    return LINKED_LIST_CODING_EXERCISES.filter((ex) => {
      if (topicFilter !== "all" && ex.topic !== topicFilter) return false
      if (diffFilter !== "all" && ex.difficulty !== diffFilter) return false
      return true
    })
  }, [diffFilter, topicFilter])

  return (
    <Stack gap={12} data-testid="linked-list-practice-explorer">
      <Card variant="framed">
        <CardHeader>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: "0.5rem",
              width: "100%",
            }}
          >
            <strong style={{ fontSize: "1rem" }}>
              Linked List Coding Exercises ({filtered.length} / {LINKED_LIST_CODING_EXERCISES.length})
            </strong>
            <Badge tone="note">Self-paced exercises + verified fixtures</Badge>
          </div>
        </CardHeader>
        <CardContent>
          <Stack gap={12}>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
                gap: "0.6rem",
              }}
            >
              <SelectField
                label="Filter by topic"
                value={topicFilter}
                onValueChange={(v) => setTopicFilter(v as "all" | LinkedListExerciseTopic)}
                options={EXERCISE_TOPICS.map((t) => ({ value: t.value, label: t.label }))}
              />
              <SelectField
                label="Filter by difficulty"
                value={diffFilter}
                onValueChange={(v) =>
                  setDiffFilter(v as "all" | "beginner" | "intermediate" | "advanced")
                }
                options={[
                  { value: "all", label: "Difficulty: All (10 Beginner · 14 Intermediate · 8 Advanced)" },
                  { value: "beginner", label: "Beginner (10)" },
                  { value: "intermediate", label: "Intermediate (14)" },
                  { value: "advanced", label: "Advanced (8)" },
                ]}
              />
            </div>

            <Stack gap={12}>
              {filtered.map((ex) => {
                const hintOpen = Boolean(revealedHints[ex.id])
                const solOpen = Boolean(revealedSolutions[ex.id])
                const algo = ex.relatedAlgorithmId ? mapById.get(ex.relatedAlgorithmId) : undefined

                return (
                  <Card key={ex.id} variant="framed">
                    <CardContent style={{ padding: "0.95rem" }}>
                      <Stack gap={8}>
                        <div
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                            flexWrap: "wrap",
                            gap: "0.5rem",
                          }}
                        >
                          <strong style={{ fontSize: "0.96rem" }}>{ex.title}</strong>
                          <div style={{ display: "flex", gap: "0.35rem", flexWrap: "wrap" }}>
                            <Badge tone="note">{ex.topic}</Badge>
                            <Badge tone={ex.difficulty === "beginner" ? "success" : "warning"}>
                              {ex.difficulty}
                            </Badge>
                          </div>
                        </div>

                        <Text variant="small" style={{ margin: 0 }}>
                          {ex.statement}
                        </Text>
                        <Text variant="caption" style={{ color: "var(--text-secondary)" }}>
                          <strong>Contract:</strong> <code>{ex.contract}</code> ·{" "}
                          <strong>Constraints:</strong> {ex.constraints}
                        </Text>
                        <Text variant="caption" style={{ color: "var(--text-secondary)" }}>
                          <strong>Sample fixture:</strong> <code>{ex.sampleCase.inputSummary}</code> →{" "}
                          <code>{ex.sampleCase.expectedSummary}</code>
                        </Text>
                        <Text variant="caption" style={{ color: "var(--text-secondary)" }}>
                          <strong>Edge cases:</strong> {ex.edgeCases.join(" · ")}
                        </Text>

                        <div style={{ display: "flex", gap: "0.45rem", flexWrap: "wrap" }}>
                          <Button
                            size="xs"
                            variant={hintOpen ? "primary" : "outline"}
                            onClick={() =>
                              setRevealedHints((prev) => ({ ...prev, [ex.id]: !prev[ex.id] }))
                            }
                          >
                            {hintOpen ? "Hide hint" : "Show hint"}
                          </Button>
                          <Button
                            size="xs"
                            variant={solOpen ? "primary" : "outline"}
                            onClick={() =>
                              setRevealedSolutions((prev) => ({ ...prev, [ex.id]: !prev[ex.id] }))
                            }
                          >
                            {solOpen ? "Hide reference solution" : "Show reference solution"}
                          </Button>
                          <Button asChild size="xs" variant="ghost">
                            <Link href={ex.relatedDocHref}>Docs</Link>
                          </Button>
                          {algo && (
                            <Button asChild size="xs" variant="ghost">
                              <Link href={algo.visualizationPath}>Playground</Link>
                            </Button>
                          )}
                        </div>

                        {hintOpen && (
                          <InsetPanel style={{ padding: "0.7rem" }}>
                            <Text variant="small" style={{ margin: 0 }}>
                              <strong>Hint:</strong> {ex.hint}
                            </Text>
                          </InsetPanel>
                        )}

                        {solOpen && (
                          <InsetPanel style={{ padding: "0.7rem", overflowX: "auto" }}>
                            <pre style={{ margin: 0, fontSize: "0.78rem", lineHeight: 1.45 }}>
                              <code>{ex.solutionCode}</code>
                            </pre>
                          </InsetPanel>
                        )}
                      </Stack>
                    </CardContent>
                  </Card>
                )
              })}
            </Stack>
          </Stack>
        </CardContent>
      </Card>
    </Stack>
  )
}

export function LinkedListKnowledgeCheckSuite({
  topicFilter: defaultTopic = "all",
  limit,
}: {
  topicFilter?: "all" | LinkedListKnowledgeItem["topic"]
  limit?: number
}) {
  const [topic, setTopic] = useState<"all" | LinkedListKnowledgeItem["topic"]>(defaultTopic)

  const items = useMemo(() => {
    const matched = LINKED_LIST_KNOWLEDGE_CHECK_BANK.filter(
      (q) => topic === "all" || q.topic === topic,
    )
    return limit ? matched.slice(0, limit) : matched
  }, [limit, topic])

  return (
    <Stack gap={12} data-testid="linked-list-knowledge-suite">
      {!limit && (
        <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap", alignItems: "center" }}>
          {(
            [
              { id: "all", label: `All Checks (${LINKED_LIST_KNOWLEDGE_CHECK_BANK.length})` },
              { id: "fundamentals", label: "Fundamentals" },
              { id: "memory", label: "Memory" },
              { id: "operations", label: "Core Ops" },
              { id: "pointers", label: "Pointers & Cycles" },
              { id: "multi-list", label: "Multi-List" },
            ] as const
          ).map((tab) => (
            <Button
              key={tab.id}
              size="xs"
              variant={topic === tab.id ? "primary" : "outline"}
              onClick={() => setTopic(tab.id)}
            >
              {tab.label}
            </Button>
          ))}
        </div>
      )}

      <AlgorithmKnowledgeCheck
        questions={items.map((item) => ({
          id: item.id,
          prompt: item.prompt,
          options: item.options,
          correctIndex: item.correctIndex,
          explanation: item.explanation,
        }))}
      />
    </Stack>
  )
}

export function LinkedListPredictionDrills() {
  return (
    <Stack gap={12} data-testid="linked-list-prediction-drills">
      <PredictionChallenge
        algorithmId="linked-list-traversal"
        preset="linked-list-basic"
        targetMetric="referenceReads"
        prompt="On [10, 20, 30, 40, 50] with bounded visit limit = 3 (linked-list-basic), how many next-link reads execute?"
      />
      <PredictionChallenge
        algorithmId="cycle-removal"
        preset="linked-list-cycle-lasso"
        targetMetric="referenceWrites"
        prompt="On lasso [10, 20, 30, 40, 50] (N5.next -> N3), how many structural referenceWrites repair the cycle?"
      />
      <PredictionChallenge
        algorithmId="linked-list-reversal"
        preset="linked-list-reverse-classic"
        targetMetric="nodeAllocations"
        prompt="In canonical iterative reversal of [10, 20, 30, 40], how many new heap node allocations occur?"
      />
    </Stack>
  )
}
