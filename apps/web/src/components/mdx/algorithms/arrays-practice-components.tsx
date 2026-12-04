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
import {
  ARRAY_PRACTICE_PROBLEMS,
  type ArrayPracticeTopic,
} from "./arrays-practice-bank"
import { getDocsAlgorithmRegistry } from "./helpers"

const TOPIC_OPTIONS: readonly { value: "all" | ArrayPracticeTopic; label: string }[] = [
  { value: "all", label: `All Topics (${ARRAY_PRACTICE_PROBLEMS.length})` },
  { value: "fundamentals", label: "Array Fundamentals (5)" },
  { value: "traversal", label: "Array Traversal (4)" },
  { value: "insertion-deletion", label: "Insertion & Deletion (6)" },
  { value: "reversal-rotation", label: "Reversal & Rotation (6)" },
  { value: "prefix-suffix", label: "Prefix & Suffix Sums (9)" },
  { value: "difference-array", label: "Difference Arrays (5)" },
  { value: "two-pointers", label: "Two Pointers (7)" },
  { value: "sliding-window", label: "Sliding Window (7)" },
  { value: "kadane", label: "Kadane's Algorithm (6)" },
  { value: "dutch-national-flag", label: "Dutch National Flag (5)" },
]

export function ArraysPracticeExplorer() {
  const [topicFilter, setTopicFilter] = useState<"all" | ArrayPracticeTopic>("all")
  const [diffFilter, setDiffFilter] = useState<"all" | "beginner" | "intermediate" | "advanced">("all")
  const [revealedHints, setRevealedHints] = useState<Record<string, boolean>>({})
  const [revealedSolutions, setRevealedSolutions] = useState<Record<string, boolean>>({})

  const mapById = useMemo(() => {
    const registry = getDocsAlgorithmRegistry()
    return new Map(buildAlgorithmDocMappings(registry, "arrays").map((m) => [m.algorithmId, m]))
  }, [])

  const filtered = useMemo(() => {
    return ARRAY_PRACTICE_PROBLEMS.filter((p) => {
      if (topicFilter !== "all" && p.topic !== topicFilter) return false
      if (diffFilter !== "all" && p.difficulty !== diffFilter) return false
      return true
    })
  }, [topicFilter, diffFilter])

  return (
    <Stack gap={12} data-testid="arrays-practice-explorer">
      <Card variant="framed">
        <CardHeader>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.5rem", width: "100%" }}>
            <strong style={{ fontSize: "1rem" }}>
              Array Algorithms Practice Bank ({filtered.length} / {ARRAY_PRACTICE_PROBLEMS.length})
            </strong>
            <Badge tone="note">Self-paced exercises + verified fixtures (manual review)</Badge>
          </div>
        </CardHeader>
        <CardContent>
          <Stack gap={12}>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "0.6rem" }}>
              <SelectField
                label="Filter by topic"
                value={topicFilter}
                onValueChange={(v) => setTopicFilter(v as "all" | ArrayPracticeTopic)}
                options={TOPIC_OPTIONS.map((t) => ({ value: t.value, label: t.label }))}
              />
              <SelectField
                label="Filter by difficulty"
                value={diffFilter}
                onValueChange={(v) =>
                  setDiffFilter(v as "all" | "beginner" | "intermediate" | "advanced")
                }
                options={[
                  { value: "all", label: "Difficulty: All" },
                  { value: "beginner", label: "Beginner" },
                  { value: "intermediate", label: "Intermediate" },
                  { value: "advanced", label: "Advanced" },
                ]}
              />
            </div>

            <div style={{ display: "grid", gap: "0.75rem" }}>
              {filtered.map((problem) => {
                const hintOpen = Boolean(revealedHints[problem.id])
                const solOpen = Boolean(revealedSolutions[problem.id])
                const primaryAlgo = problem.relatedAlgorithmIds
                  .map((id) => mapById.get(id))
                  .find(Boolean)

                return (
                  <Card key={problem.id} variant="framed">
                    <CardContent style={{ padding: "0.9rem" }}>
                      <Stack gap={8}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.5rem", flexWrap: "wrap" }}>
                          <strong style={{ fontSize: "0.96rem" }}>
                            {problem.id.toUpperCase()} · {problem.title}
                          </strong>
                          <div style={{ display: "flex", gap: "0.35rem", flexWrap: "wrap" }}>
                            <Badge tone="information">{problem.topicLabel}</Badge>
                            <Badge
                              tone={
                                problem.difficulty === "beginner"
                                  ? "success"
                                  : problem.difficulty === "intermediate"
                                    ? "warning"
                                    : "danger"
                              }
                            >
                              {problem.difficulty}
                            </Badge>
                          </div>
                        </div>

                        <Text variant="body" style={{ fontSize: "0.86rem" }}>
                          {problem.statement}
                        </Text>

                        <InsetPanel style={{ padding: "0.55rem 0.7rem" }}>
                          <Text variant="caption" style={{ color: "var(--text-secondary)" }}>
                            <strong>Constraints:</strong> {problem.constraints} &middot;{" "}
                            <strong>Example:</strong> <code>{problem.example}</code>
                          </Text>
                        </InsetPanel>

                        <div style={{ display: "flex", gap: "0.45rem", flexWrap: "wrap", alignItems: "center" }}>
                          <Button
                            size="sm"
                            variant={hintOpen ? "primary" : "outline"}
                            onClick={() =>
                              setRevealedHints((prev) => ({
                                ...prev,
                                [problem.id]: !hintOpen,
                              }))
                            }
                          >
                            {hintOpen ? "Hide Hint" : "Show Hint"}
                          </Button>
                          <Button
                            size="sm"
                            variant={solOpen ? "primary" : "outline"}
                            onClick={() =>
                              setRevealedSolutions((prev) => ({
                                ...prev,
                                [problem.id]: !solOpen,
                              }))
                            }
                          >
                            {solOpen ? "Hide Reference Solution" : "Show Reference Solution"}
                          </Button>
                          {primaryAlgo && (
                            <Button asChild size="sm" variant="outline">
                              <Link href={primaryAlgo.visualizationPath}>
                                Open {primaryAlgo.name} Lab
                              </Link>
                            </Button>
                          )}
                        </div>

                        {hintOpen && (
                          <InsetPanel style={{ padding: "0.55rem 0.7rem" }}>
                            <Text variant="caption">
                              <strong>Hint:</strong> {problem.hint}
                            </Text>
                          </InsetPanel>
                        )}

                        {solOpen && (
                          <InsetPanel style={{ padding: "0.65rem 0.75rem" }}>
                            <Stack gap={4}>
                              <Text variant="caption">
                                <strong>Complexity:</strong> {problem.complexity} &middot;{" "}
                                <strong>Edge Cases:</strong> {problem.edgeCases}
                              </Text>
                              <Text variant="caption">{problem.explanation}</Text>
                              <code style={{ fontSize: "0.78rem", whiteSpace: "pre-wrap" }}>
                                {problem.referenceSolution}
                              </code>
                              <Text variant="caption" style={{ color: "var(--text-secondary)" }}>
                                Verified fixture:{" "}
                                <code>
                                  input={JSON.stringify(problem.fixture.input)} &rarr; output=
                                  {JSON.stringify(problem.fixture.expectedOutput)}
                                </code>
                              </Text>
                            </Stack>
                          </InsetPanel>
                        )}
                      </Stack>
                    </CardContent>
                  </Card>
                )
              })}
            </div>
          </Stack>
        </CardContent>
      </Card>
    </Stack>
  )
}
