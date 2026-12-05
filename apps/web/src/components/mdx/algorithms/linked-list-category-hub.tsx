"use client"

import { buildAlgorithmDocMappings } from "@rabit/algorithm-engine"
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  Input,
  InsetPanel,
  Stack,
  Text,
} from "@rabit/ui"
import Link from "next/link"
import { useEffect, useMemo, useState } from "react"
import { publicEnv } from "@/config/env"
import { getSupabaseConfig } from "@/config/env-schema"
import { createSupabaseBrowserClient } from "@/lib/supabase/client"
import { getDocsAlgorithmRegistry } from "./helpers"

export interface LinkedListLearningGroupSpec {
  id: string
  stageLabel: string
  title: string
  subtitle: string
  algorithmIds: readonly string[]
  guideLinks: readonly { label: string; href: string }[]
}

export const LINKED_LIST_LEARNING_GROUPS: readonly LinkedListLearningGroupSpec[] = [
  {
    id: "foundations",
    stageLabel: "Stage 1",
    title: "Foundations & Memory Model",
    subtitle: "Nodes, references, noncontiguous addresses, and singly/doubly/circular invariants",
    algorithmIds: ["linked-list-traversal"],
    guideLinks: [
      { label: "Fundamentals", href: "/docs/algorithms/linked-lists/fundamentals" },
      { label: "Nodes & References", href: "/docs/algorithms/linked-lists/nodes-and-references" },
      { label: "Memory Model", href: "/docs/algorithms/linked-lists/memory-model" },
      { label: "Singly", href: "/docs/algorithms/linked-lists/singly-linked-list" },
      { label: "Doubly", href: "/docs/algorithms/linked-lists/doubly-linked-list" },
      { label: "Circular", href: "/docs/algorithms/linked-lists/circular-linked-list" },
    ],
  },
  {
    id: "core-operations",
    stageLabel: "Stage 2",
    title: "Core Operations & Pointer Rewiring",
    subtitle: "Traversal modes, node allocation splicing, detachment, and iterative/recursive reversal",
    algorithmIds: [
      "linked-list-traversal",
      "linked-list-insertion",
      "linked-list-deletion",
      "linked-list-reversal",
    ],
    guideLinks: [],
  },
  {
    id: "pointer-algorithms",
    stageLabel: "Stage 3",
    title: "Fast / Slow & Cycle Algorithms",
    subtitle: "Fixed-ratio midpoint lookup, Floyd rendezvous math, entry resolution, and 1-write repair",
    algorithmIds: ["find-middle-node", "cycle-detection", "cycle-removal"],
    guideLinks: [],
  },
  {
    id: "multi-list",
    stageLabel: "Stage 4",
    title: "Multiple Lists & Identity",
    subtitle: "Stable reference merge, fixed-gap Nth removal, and Y-shape identity convergence",
    algorithmIds: [
      "merge-sorted-linked-lists",
      "remove-nth-node-from-end",
      "intersection-of-linked-lists",
    ],
    guideLinks: [
      { label: "Complexity", href: "/docs/algorithms/linked-lists/complexity" },
      { label: "Comparisons", href: "/docs/algorithms/linked-lists/comparison" },
      { label: "Choosing Guide", href: "/docs/algorithms/linked-lists/choosing-a-linked-list" },
      { label: "Interview Guide", href: "/docs/algorithms/linked-lists/interview-guide" },
      { label: "Practice Problems", href: "/docs/algorithms/linked-lists/practice" },
    ],
  },
] as const

export const LINKED_LIST_CURRICULUM_ORDER: readonly {
  articleKey: string
  title: string
  href: string
  group: string
}[] = [
  { articleKey: "cs.algorithms.linked-lists.fundamentals", title: "Linked List Fundamentals", href: "/docs/algorithms/linked-lists/fundamentals", group: "Getting Started" },
  { articleKey: "cs.algorithms.linked-lists.nodes-and-references", title: "Nodes & References", href: "/docs/algorithms/linked-lists/nodes-and-references", group: "Getting Started" },
  { articleKey: "cs.algorithms.linked-lists.memory-model", title: "Memory Model", href: "/docs/algorithms/linked-lists/memory-model", group: "Getting Started" },
  { articleKey: "cs.algorithms.linked-lists.singly-linked-list", title: "Singly Linked Lists", href: "/docs/algorithms/linked-lists/singly-linked-list", group: "List Types" },
  { articleKey: "cs.algorithms.linked-lists.doubly-linked-list", title: "Doubly Linked Lists", href: "/docs/algorithms/linked-lists/doubly-linked-list", group: "List Types" },
  { articleKey: "cs.algorithms.linked-lists.circular-linked-list", title: "Circular Linked Lists", href: "/docs/algorithms/linked-lists/circular-linked-list", group: "List Types" },
  { articleKey: "cs.algorithms.linked-lists.linked-list-traversal", title: "Linked List Traversal", href: "/docs/algorithms/linked-lists/linked-list-traversal", group: "Core Operations" },
  { articleKey: "cs.algorithms.linked-lists.linked-list-insertion", title: "Linked List Insertion", href: "/docs/algorithms/linked-lists/linked-list-insertion", group: "Core Operations" },
  { articleKey: "cs.algorithms.linked-lists.linked-list-deletion", title: "Linked List Deletion", href: "/docs/algorithms/linked-lists/linked-list-deletion", group: "Core Operations" },
  { articleKey: "cs.algorithms.linked-lists.linked-list-reversal", title: "Linked List Reversal", href: "/docs/algorithms/linked-lists/linked-list-reversal", group: "Core Operations" },
  { articleKey: "cs.algorithms.linked-lists.find-middle-node", title: "Find Middle Node", href: "/docs/algorithms/linked-lists/find-middle-node", group: "Pointer Algorithms" },
  { articleKey: "cs.algorithms.linked-lists.cycle-detection", title: "Floyd's Cycle Detection", href: "/docs/algorithms/linked-lists/cycle-detection", group: "Pointer Algorithms" },
  { articleKey: "cs.algorithms.linked-lists.cycle-removal", title: "Cycle Removal", href: "/docs/algorithms/linked-lists/cycle-removal", group: "Pointer Algorithms" },
  { articleKey: "cs.algorithms.linked-lists.merge-sorted-linked-lists", title: "Merge Sorted Linked Lists", href: "/docs/algorithms/linked-lists/merge-sorted-linked-lists", group: "Multiple Lists" },
  { articleKey: "cs.algorithms.linked-lists.remove-nth-node-from-end", title: "Remove Nth Node from End", href: "/docs/algorithms/linked-lists/remove-nth-node-from-end", group: "Multiple Lists" },
  { articleKey: "cs.algorithms.linked-lists.intersection-of-linked-lists", title: "Intersection of Linked Lists", href: "/docs/algorithms/linked-lists/intersection-of-linked-lists", group: "Multiple Lists" },
  { articleKey: "cs.algorithms.linked-lists.complexity", title: "Complexity Reference", href: "/docs/algorithms/linked-lists/complexity", group: "Analysis" },
  { articleKey: "cs.algorithms.linked-lists.comparison", title: "Algorithm Comparison", href: "/docs/algorithms/linked-lists/comparison", group: "Analysis" },
  { articleKey: "cs.algorithms.linked-lists.choosing-a-linked-list", title: "Choosing a Linked List", href: "/docs/algorithms/linked-lists/choosing-a-linked-list", group: "Analysis" },
  { articleKey: "cs.algorithms.linked-lists.interview-guide", title: "Interview Guide", href: "/docs/algorithms/linked-lists/interview-guide", group: "Preparation" },
  { articleKey: "cs.algorithms.linked-lists.practice", title: "Practice Problems", href: "/docs/algorithms/linked-lists/practice", group: "Preparation" },
] as const

interface ProgressRow {
  article_key?: string
  status?: string
}

export function LinkedListsLearningHub() {
  const registry = useMemo(() => getDocsAlgorithmRegistry(), [])
  const mappings = useMemo(
    () => buildAlgorithmDocMappings(registry, "linked-lists"),
    [registry],
  )
  const mapById = useMemo(
    () => new Map(mappings.map((m) => [m.algorithmId, m])),
    [mappings],
  )

  const [authProgress, setAuthProgress] = useState<{
    loaded: boolean
    authenticated: boolean
    completedKeys: string[]
  }>({
    loaded: false,
    authenticated: false,
    completedKeys: [],
  })

  useEffect(() => {
    let active = true
    async function loadProgress() {
      if (!getSupabaseConfig(publicEnv)) {
        if (active) {
          setAuthProgress({ loaded: true, authenticated: false, completedKeys: [] })
        }
        return
      }
      try {
        const supabase = createSupabaseBrowserClient()
        const { data } = await supabase.auth.getSession()
        if (!active) return
        if (!data.session?.user?.id) {
          setAuthProgress({ loaded: true, authenticated: false, completedKeys: [] })
          return
        }
        const res = await fetch("/api/workspace/progress", { credentials: "same-origin" })
        if (!active) return
        if (!res.ok) {
          setAuthProgress({ loaded: true, authenticated: false, completedKeys: [] })
          return
        }
        const json = (await res.json()) as {
          items?: ProgressRow[]
          records?: ProgressRow[]
        }
        const rows = json.items ?? json.records ?? []
        const completed = rows
          .filter(
            (r) =>
              typeof r.article_key === "string" &&
              r.article_key.startsWith("cs.algorithms.linked-lists.") &&
              r.status === "completed",
          )
          .map((r) => r.article_key as string)
        setAuthProgress({
          loaded: true,
          authenticated: true,
          completedKeys: Array.from(new Set(completed)),
        })
      } catch {
        if (!active) return
        setAuthProgress({ loaded: true, authenticated: false, completedKeys: [] })
      }
    }
    void loadProgress()
    return () => {
      active = false
    }
  }, [])

  const completedSet = useMemo(
    () => new Set(authProgress.completedKeys),
    [authProgress.completedKeys],
  )
  const nextCurriculumStep = useMemo(
    () =>
      LINKED_LIST_CURRICULUM_ORDER.find((item) => !completedSet.has(item.articleKey)) ??
      LINKED_LIST_CURRICULUM_ORDER[0]!,
    [completedSet],
  )

  return (
    <Stack gap={12} data-testid="linked-lists-learning-hub">
      <Card variant="framed">
        <CardHeader>
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              justifyContent: "space-between",
              alignItems: "center",
              gap: "0.75rem",
              width: "100%",
            }}
          >
            <Stack gap={4}>
              <Text
                variant="caption"
                as="span"
                style={{
                  color: "var(--text-secondary)",
                  fontWeight: 700,
                  letterSpacing: "0.06em",
                }}
              >
                ALGORITHMS / LINKED LISTS · COMPLETE CURRICULUM
              </Text>
              <strong style={{ fontSize: "1.25rem" }}>
                Master Linked Lists ({mappings.length} engines · {LINKED_LIST_CURRICULUM_ORDER.length} guides)
              </strong>
            </Stack>
            <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
              <Button asChild size="sm" variant="primary">
                <Link href={nextCurriculumStep.href}>
                  {authProgress.authenticated && authProgress.completedKeys.length > 0
                    ? `Continue: ${nextCurriculumStep.title}`
                    : "Start Fundamentals"}
                </Link>
              </Button>
              <Button asChild size="sm" variant="outline">
                <Link href="/algorithms/linked-lists">Open Playgrounds ({mappings.length})</Link>
              </Button>
              <Button asChild size="sm" variant="outline">
                <Link href="/docs/algorithms/linked-lists/practice">Practice (32)</Link>
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <Stack gap={12}>
            <div className="rabit-algo-stat-grid">
              <div className="rabit-algo-stat-card">
                <span className="rabit-algo-kicker">Interactive labs</span>
                <strong>{mappings.length}</strong>
              </div>
              <div className="rabit-algo-stat-card">
                <span className="rabit-algo-kicker">Curriculum articles</span>
                <strong>{LINKED_LIST_CURRICULUM_ORDER.length}</strong>
              </div>
              <div className="rabit-algo-stat-card">
                <span className="rabit-algo-kicker">Interview Q&amp;A</span>
                <strong>42</strong>
              </div>
              <div className="rabit-algo-stat-card">
                <span className="rabit-algo-kicker">Verified exercises</span>
                <strong>32</strong>
              </div>
            </div>

            {authProgress.authenticated && (
              <InsetPanel style={{ padding: "0.65rem 0.8rem" }}>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    flexWrap: "wrap",
                    gap: "0.5rem",
                  }}
                >
                  <Text variant="caption" style={{ fontSize: "0.82rem" }}>
                    Authenticated progress:{" "}
                    <strong>
                      {authProgress.completedKeys.length} / {LINKED_LIST_CURRICULUM_ORDER.length}
                    </strong>{" "}
                    chapters completed
                  </Text>
                  <Badge tone="success">
                    {Math.round(
                      (authProgress.completedKeys.length / LINKED_LIST_CURRICULUM_ORDER.length) *
                        100,
                    )}
                    %
                  </Badge>
                </div>
              </InsetPanel>
            )}

            <InsetPanel style={{ padding: "0.75rem" }}>
              <svg
                viewBox="0 0 640 108"
                width="100%"
                role="img"
                aria-label="Reference-based storage model showing noncontiguous heap addresses linked via next references"
                style={{ maxHeight: "108px", display: "block" }}
              >
                {[
                  { id: "N1", val: 10, addr: "0x1040", x: 16 },
                  { id: "N2", val: 20, addr: "0x1188", x: 166 },
                  { id: "N3", val: 30, addr: "0x10C8", x: 316 },
                  { id: "N4", val: 40, addr: "0x1210", x: 466 },
                ].map((node, idx) => (
                  <g key={node.id}>
                    <rect
                      x={node.x}
                      y={24}
                      width={118}
                      height={52}
                      rx={8}
                      fill="var(--surface-elevated, #181a20)"
                      stroke={idx === 1 ? "var(--accent, #2563eb)" : "var(--border-strong, #52525b)"}
                      strokeWidth={idx === 1 ? 2 : 1.2}
                    />
                    <text
                      x={node.x + 59}
                      y={16}
                      textAnchor="middle"
                      fontSize="10"
                      fill="var(--text-secondary, #9ca3af)"
                    >
                      {node.id} · {node.addr}
                    </text>
                    <line
                      x1={node.x + 62}
                      y1={24}
                      x2={node.x + 62}
                      y2={76}
                      stroke="var(--border, #3f3f46)"
                      strokeWidth={1}
                    />
                    <text
                      x={node.x + 31}
                      y={55}
                      textAnchor="middle"
                      fontSize="14"
                      fontWeight="700"
                      fill="var(--foreground, #f4f4f5)"
                    >
                      {node.val}
                    </text>
                    <text
                      x={node.x + 90}
                      y={54}
                      textAnchor="middle"
                      fontSize="11"
                      fill="var(--text-secondary, #9ca3af)"
                    >
                      {idx < 3 ? `→ N${idx + 2}` : "null"}
                    </text>
                    {idx < 3 && (
                      <line
                        x1={node.x + 118}
                        y1={50}
                        x2={node.x + 162}
                        y2={50}
                        stroke="var(--accent, #3b82f6)"
                        strokeWidth={1.8}
                      />
                    )}
                    <text
                      x={node.x + 59}
                      y={93}
                      textAnchor="middle"
                      fontSize="10"
                      fill="var(--text-secondary, #9ca3af)"
                    >
                      {idx === 0 ? "head" : idx === 3 ? "tail" : "node"}
                    </text>
                  </g>
                ))}
              </svg>
              <Text
                variant="caption"
                as="p"
                style={{ margin: "0.35rem 0 0", color: "var(--text-secondary)" }}
              >
                <strong>Reference-based storage:</strong> Logical order (<code>N1 → N2 → N3 → N4</code>) is independent of physical placement (<code>0x1040</code>, <code>0x1188</code>, <code>0x10C8</code>, <code>0x1210</code>).
              </Text>
            </InsetPanel>

            <div className="rabit-ll-invariant-list">
              {LINKED_LIST_LEARNING_GROUPS.map((group) => (
                <InsetPanel key={group.id}>
                  <Stack gap={8}>
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        gap: "0.4rem",
                        flexWrap: "wrap",
                      }}
                    >
                      <Badge tone="note">{group.stageLabel}</Badge>
                      <span style={{ fontSize: "0.72rem", color: "var(--text-secondary)" }}>
                        {group.algorithmIds.length} lab{group.algorithmIds.length > 1 ? "s" : ""}
                      </span>
                    </div>
                    <strong style={{ fontSize: "0.96rem" }}>{group.title}</strong>
                    <Text variant="caption" style={{ color: "var(--text-secondary)" }}>
                      {group.subtitle}
                    </Text>
                    <div style={{ display: "flex", flexWrap: "wrap", gap: "0.35rem" }}>
                      {group.algorithmIds.map((algoId) => {
                        const m = mapById.get(algoId)
                        if (!m) return null
                        return (
                          <Button key={algoId} asChild size="xs" variant="outline">
                            <Link href={m.documentationPath}>{m.name}</Link>
                          </Button>
                        )
                      })}
                      {group.guideLinks.map((g) => (
                        <Button key={g.href} asChild size="xs" variant="ghost">
                          <Link href={g.href}>{g.label}</Link>
                        </Button>
                      ))}
                    </div>
                  </Stack>
                </InsetPanel>
              ))}
            </div>
          </Stack>
        </CardContent>
      </Card>
    </Stack>
  )
}

export function LinkedListsDirectory() {
  const registry = useMemo(() => getDocsAlgorithmRegistry(), [])
  const mappings = useMemo(
    () => buildAlgorithmDocMappings(registry, "linked-lists"),
    [registry],
  )
  const [query, setQuery] = useState("")
  const [difficulty, setDifficulty] = useState<"all" | "beginner" | "intermediate" | "advanced">(
    "all",
  )

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return mappings.filter((item) => {
      if (difficulty !== "all" && item.difficulty !== difficulty) return false
      if (!q) return true
      return (
        item.name.toLowerCase().includes(q) ||
        item.algorithmId.toLowerCase().includes(q) ||
        item.strategy.toLowerCase().includes(q)
      )
    })
  }, [difficulty, mappings, query])

  return (
    <Stack gap={12} data-testid="linked-lists-directory">
      <Card variant="framed">
        <CardHeader>
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              justifyContent: "space-between",
              alignItems: "center",
              gap: "0.6rem",
              width: "100%",
            }}
          >
            <div>
              <strong style={{ fontSize: "1rem" }}>
                All {mappings.length} Registry-Verified Linked List Labs
              </strong>
              <Text variant="caption" as="p" style={{ margin: "0.2rem 0 0", color: "var(--text-secondary)" }}>
                Filter canonical linked list engines and launch either the documentation guide or interactive playground.
              </Text>
            </div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "0.45rem", alignItems: "center" }}>
              <Input
                aria-label="Filter linked list algorithms"
                placeholder="Search algorithms..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                style={{ width: "180px", maxWidth: "100%" }}
              />
              <div style={{ display: "flex", gap: "0.25rem", flexWrap: "wrap" }}>
                {(["all", "beginner", "intermediate"] as const).map((level) => (
                  <Button
                    key={level}
                    size="xs"
                    variant={difficulty === level ? "primary" : "outline"}
                    onClick={() => setDifficulty(level)}
                  >
                    {level === "all" ? "All" : level.charAt(0).toUpperCase() + level.slice(1)}
                  </Button>
                ))}
              </div>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="rabit-ll-invariant-list">
            {filtered.map((item) => (
              <InsetPanel key={item.algorithmId}>
                <Stack gap={8}>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      gap: "0.4rem",
                      flexWrap: "wrap",
                    }}
                  >
                    <Badge tone={item.difficulty === "beginner" ? "success" : "note"}>
                      {item.difficulty}
                    </Badge>
                    <span style={{ fontSize: "0.72rem", color: "var(--text-secondary)" }}>
                      {item.inPlace ? "In-place" : "Auxiliary stack/map"}
                    </span>
                  </div>
                  <strong>{item.name}</strong>
                  <Text variant="caption" style={{ color: "var(--text-secondary)" }}>
                    Strategy: <code>{item.strategy}</code>
                  </Text>
                  <div className="rabit-algo-row">
                    <Button asChild size="xs" variant="primary">
                      <Link href={item.visualizationPath}>Open playground</Link>
                    </Button>
                    <Button asChild size="xs" variant="outline">
                      <Link href={item.documentationPath}>Read guide</Link>
                    </Button>
                  </div>
                </Stack>
              </InsetPanel>
            ))}
          </div>
        </CardContent>
      </Card>
    </Stack>
  )
}

export function LinkedListNextCategoryPrep() {
  return (
    <Card variant="framed" data-testid="linked-list-next-category-prep">
      <CardHeader>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.5rem", width: "100%" }}>
          <strong style={{ fontSize: "0.98rem" }}>Next Category Bridge: Stacks &amp; Queues (Phase 20.5)</strong>
          <Badge tone="note">Curriculum roadmap preview</Badge>
        </div>
      </CardHeader>
      <CardContent>
        <Stack gap={12}>
          <Text variant="small" style={{ margin: 0, color: "var(--text-secondary)" }}>
            The pointer primitives built here — <code>head</code>/<code>tail</code> boundary invariants, node allocation/release tracking, and single-write rewires — directly power linked-list-backed Stacks and Queues:
          </Text>
          <div className="rabit-ll-invariant-list">
            <InsetPanel>
              <Stack gap={8}>
                <strong>LIFO Stack on Singly Head</strong>
                <Text variant="caption" style={{ color: "var(--text-secondary)" }}>
                  Map <code>push(x)</code> to Θ(1) head insertion and <code>pop()</code> to Θ(1) head deletion — zero tail pointer required.
                </Text>
              </Stack>
            </InsetPanel>
            <InsetPanel>
              <Stack gap={8}>
                <strong>FIFO Queue on Head + Tail</strong>
                <Text variant="caption" style={{ color: "var(--text-secondary)" }}>
                  Map <code>enqueue(x)</code> to Θ(1) maintained-tail append and <code>dequeue()</code> to Θ(1) head deletion.
                </Text>
              </Stack>
            </InsetPanel>
            <InsetPanel>
              <Stack gap={8}>
                <strong>Double-Ended Queue (Deque)</strong>
                <Text variant="caption" style={{ color: "var(--text-secondary)" }}>
                  Requires doubly linked <code>prev</code> + <code>next</code> pointers (or circular ring array) so <code>popBack()</code> runs in Θ(1).
                </Text>
              </Stack>
            </InsetPanel>
          </div>
        </Stack>
      </CardContent>
    </Card>
  )
}
