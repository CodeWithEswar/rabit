"use client"

import type { EvaluatedRoadmapNode } from "@rabit/progression"
import {
  Button,
  DatePickerField,
  Drawer,
  DropdownMenu,
  HelpTooltip,
  IconButton,
  XpProgressBar,
  toast,
  type MenuAction,
} from "@rabit/ui"
import { Icon } from "@rabit/ui/icons"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useCallback, useMemo, useState } from "react"
import type { EnrichedRoadmapCard } from "../types"
import { LearningShell } from "./learning-shell"
import { RoadmapFlowCanvas } from "./roadmap-flow-canvas"

type ViewMode = "graph" | "list" | "milestones"

export function RoadmapDetailView({
  card,
  allRoadmaps,
  dueRevisionsCount,
}: {
  card: EnrichedRoadmapCard
  allRoadmaps: readonly EnrichedRoadmapCard[]
  dueRevisionsCount: number
}) {
  const router = useRouter()
  const [viewMode, setViewMode] = useState<ViewMode>("graph")
  const [focusMode, setFocusMode] = useState(false)
  const [enrollment, setEnrollment] = useState(card.enrollment)
  const [busyAction, setBusyAction] = useState<string | null>(null)
  const [selectedNodeId, setSelectedNodeId] = useState<string>(
    card.evaluation.nodes.find((n) => n.state === "in_progress")?.id ??
      card.evaluation.nodes.find((n) => n.state === "available")?.id ??
      card.evaluation.nodes[0]?.id ??
      "",
  )
  const [activePhaseId, setActivePhaseId] = useState<string>("all")
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false)

  const { roadmap, evaluation } = card
  const nodeById = useMemo(
    () => new Map(evaluation.nodes.map((n) => [n.id, n])),
    [evaluation.nodes],
  )
  const selectedNode: EvaluatedRoadmapNode | null =
    nodeById.get(selectedNodeId) ?? evaluation.nodes[0] ?? null

  const relatedIds = useMemo(() => {
    const ids = new Set<string>()
    if (!selectedNode) return ids
    ids.add(selectedNode.id)
    for (const p of selectedNode.requiredPredecessorIds) ids.add(p)
    for (const p of selectedNode.optionalPredecessorIds) ids.add(p)
    for (const d of selectedNode.dependentNodeIds) ids.add(d)
    return ids
  }, [selectedNode])

  const visibleNodes = useMemo(
    () =>
      activePhaseId === "all"
        ? evaluation.nodes
        : evaluation.nodes.filter((n) => n.phaseId === activePhaseId),
    [activePhaseId, evaluation.nodes],
  )

  const runRoadmapAction = useCallback(
    async (
      action: "enroll" | "pause" | "resume" | "archive" | "restart" | "set_target",
      targetDate?: string | null,
    ) => {
      setBusyAction(action)
      try {
        const res = await fetch("/api/learning/roadmaps", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            roadmapId: roadmap.id,
            action,
            targetDate,
          }),
        })
        if (res.ok) {
          const json = (await res.json()) as {
            enrollment: NonNullable<EnrichedRoadmapCard["enrollment"]>
          }
          setEnrollment(json.enrollment)
          toast.success("Learning plan updated")
          router.refresh()
        } else {
          toast.error("Could not update roadmap plan")
        }
      } finally {
        setBusyAction(null)
      }
    },
    [roadmap.id, router],
  )

  const handleSelectNode = (nodeId: string, openMobileDrawer = false) => {
    setSelectedNodeId(nodeId)
    if (
      openMobileDrawer &&
      typeof window !== "undefined" &&
      window.innerWidth < 1024
    ) {
      setMobileDrawerOpen(true)
    }
  }

  const activePhaseLabel = useMemo(() => {
    if (activePhaseId === "all") return "All phases"
    const found = roadmap.phases.find((p) => p.id === activePhaseId)
    return found ? `${found.order}. ${found.title}` : "All phases"
  }, [activePhaseId, roadmap.phases])

  const viewModeLabel =
    viewMode === "graph"
      ? "Graph view"
      : viewMode === "list"
        ? "List view"
        : "Milestones"

  const mobileMenuActions: MenuAction[] = useMemo(() => {
    const actions: MenuAction[] = [
      {
        id: "view-graph",
        label: "Graph view",
        icon: <Icon name="graph" size={16} />,
        checked: viewMode === "graph",
        onSelect: () => setViewMode("graph"),
      },
      {
        id: "view-list",
        label: "List view",
        icon: <Icon name="list" size={16} />,
        checked: viewMode === "list",
        onSelect: () => setViewMode("list"),
      },
      {
        id: "view-milestones",
        label: "Milestones",
        icon: <Icon name="award" size={16} />,
        checked: viewMode === "milestones",
        onSelect: () => setViewMode("milestones"),
      },
      {
        id: "phase-all",
        label: "Phase: All phases",
        icon: <Icon name="filter" size={16} />,
        checked: activePhaseId === "all",
        onSelect: () => setActivePhaseId("all"),
      },
      ...roadmap.phases.map((ph) => ({
        id: `phase-${ph.id}`,
        label: `Phase ${ph.order}: ${ph.title}`,
        icon: <Icon name="roadmap" size={16} />,
        checked: activePhaseId === ph.id,
        onSelect: () => setActivePhaseId(ph.id),
      })),
      {
        id: "toggle-focus",
        label: focusMode ? "Exit focus mode" : "Focus mode",
        icon: <Icon name="expand" size={16} />,
        checked: focusMode,
        onSelect: () => setFocusMode((v) => !v),
      },
    ]

    if (enrollment) {
      actions.push({
        id: "restart-plan",
        label: "Restart learning plan",
        icon: <Icon name="refresh" size={16} />,
        disabled: busyAction === "restart",
        onSelect: () => void runRoadmapAction("restart"),
      })
    }
    return actions
  }, [
    activePhaseId,
    busyAction,
    enrollment,
    focusMode,
    roadmap.phases,
    runRoadmapAction,
    viewMode,
  ])

  const renderInspectorBody = (showHeading: boolean) =>
    selectedNode ? (
      <div className="rabit-ws-stack">
        {showHeading ? (
          <div>
            <span className="rabit-ws-kicker">
              {selectedNode.difficulty} · {selectedNode.estimatedMinutes} min
              {selectedNode.optional ? " · Optional" : ""}
            </span>
            <h3 className="rabit-ws-section-title" style={{ marginTop: "0.2rem" }}>
              {selectedNode.title}
            </h3>
            <p className="rabit-ws-subtitle" style={{ marginTop: "0.3rem" }}>
              {selectedNode.description}
            </p>
          </div>
        ) : (
          <p className="rabit-ws-subtitle">{selectedNode.description}</p>
        )}

      <div className="rabit-ws-pill-row">
        <span className="rabit-ws-pill">Status: {selectedNode.state.replace("_", " ")}</span>
        <span className="rabit-ws-pill">
          {selectedNode.state === "completed" ? "XP awarded (+50)" : "Eligible: +50 XP"}
        </span>
      </div>

      {selectedNode.requiredPredecessorIds.length > 0 && (
        <div>
          <span className="rabit-ws-kicker">Required prerequisites</span>
          <div className="rabit-ws-list" style={{ marginTop: "0.35rem" }}>
            {selectedNode.requiredPredecessorIds.map((pid) => {
              const p = nodeById.get(pid)
              if (!p) return null
              return (
                <button
                  key={pid}
                  type="button"
                  className="rabit-ws-row-card"
                  style={{ width: "100%", textAlign: "left" }}
                  onClick={() => setSelectedNodeId(pid)}
                >
                  <span style={{ flex: 1 }}>{p.title}</span>
                  <span className="rabit-ws-pill">{p.state}</span>
                </button>
              )
            })}
          </div>
        </div>
      )}

      {selectedNode.dependentNodeIds.length > 0 && (
        <div>
          <span className="rabit-ws-kicker">Unlocks next</span>
          <div className="rabit-ws-pill-row" style={{ marginTop: "0.35rem" }}>
            {selectedNode.dependentNodeIds.map((did) => {
              const d = nodeById.get(did)
              if (!d) return null
              return (
                <button
                  key={did}
                  type="button"
                  className="rabit-ws-pill"
                  onClick={() => setSelectedNodeId(did)}
                >
                  {d.title}
                </button>
              )
            })}
          </div>
        </div>
      )}

      <div className="rabit-ws-hero-actions">
        <Link href={selectedNode.articleHref} style={{ flex: 1 }}>
          <Button
            variant="primary"
            style={{ width: "100%" }}
            leading={<Icon name="book" size={16} />}
          >
            {selectedNode.state === "completed"
              ? "Review topic guide"
              : "Start / Read topic"}
          </Button>
        </Link>
      </div>
    </div>
  ) : null

  return (
    <LearningShell
      title={roadmap.title}
      breadcrumb={[
        { label: "Learning", href: "/learning" },
        { label: "Roadmaps", href: "/learning/roadmaps" },
        { label: roadmap.title },
      ]}
      roadmaps={allRoadmaps}
      dueRevisionsCount={dueRevisionsCount}
      mobileBackHref="/learning/roadmaps"
      forceFocusMode={focusMode}
      onExitFocus={() => setFocusMode(false)}
      actions={
        <div className="rabit-ws-header-actions">
          <Button
            size="sm"
            variant="outline"
            className="rabit-desktop-only"
            leading={<Icon name="expand" size={16} />}
            onClick={() => setFocusMode((v) => !v)}
          >
            {focusMode ? "Exit focus" : "Focus"}
          </Button>
          {!enrollment || enrollment.status === "archived" ? (
            <Button
              size="sm"
              variant="primary"
              loading={busyAction === "enroll"}
              loadingText="Enrolling…"
              onClick={() => void runRoadmapAction("enroll")}
            >
              Enroll
            </Button>
          ) : enrollment.status === "paused" ? (
            <Button
              size="sm"
              variant="primary"
              loading={busyAction === "resume"}
              loadingText="Resuming…"
              onClick={() => void runRoadmapAction("resume")}
            >
              Resume
            </Button>
          ) : (
            <Button
              size="sm"
              variant="outline"
              loading={busyAction === "pause"}
              loadingText="Pausing…"
              onClick={() => void runRoadmapAction("pause")}
            >
              Pause
            </Button>
          )}
          <div className="rabit-learn-mobile-strip" style={{ paddingTop: 0 }}>
            <DropdownMenu
              align="end"
              header={`${roadmap.title}`}
              actions={mobileMenuActions}
              trigger={
                <IconButton label="Roadmap view and filters" tooltip={false}>
                  <Icon name="more-vertical" size={18} />
                </IconButton>
              }
            />
          </div>
        </div>
      }
    >
      <div className="rabit-ws-stack">
        {/* Roadmap Header & Controls */}
        <div className="rabit-ws-bevel">
          <div className="rabit-ws-bevel-inner rabit-ws-stack">
            <div className="rabit-ws-hero">
              <div style={{ minWidth: 0 }}>
                <span className="rabit-ws-kicker">
                  {roadmap.subject} · {roadmap.difficulty} · v{roadmap.version}
                </span>
                <h1 className="rabit-ws-title">{roadmap.title}</h1>
                <p className="rabit-ws-subtitle">{roadmap.description}</p>
              </div>
              <div className="rabit-ws-pill-row rabit-learn-desktop-strip" style={{ flexDirection: "row" }}>
                {(["graph", "list", "milestones"] as const).map((m) => (
                  <Button
                    key={m}
                    size="sm"
                    variant={viewMode === m ? "primary" : "outline"}
                    onClick={() => setViewMode(m)}
                  >
                    {m === "graph"
                      ? "Graph view"
                      : m === "list"
                        ? "List view"
                        : "Milestones"}
                  </Button>
                ))}
              </div>
            </div>

            <div className="rabit-learn-split">
              <div>
                <div
                  className="rabit-xp-popover-meter-labels"
                  style={{ marginBottom: "0.3rem" }}
                >
                  <span style={{ display: "inline-flex", alignItems: "center", gap: "0.35rem" }}>
                    Required completion ({evaluation.completedRequiredCount} /{" "}
                    {evaluation.requiredCount})
                    <HelpTooltip
                      title="Progress denominator"
                      label="Completion denominator"
                      description="Only required roadmap topics count toward completion percentage. Optional nodes are shown separately."
                    />
                  </span>
                  <span>{evaluation.completionPercentage}%</span>
                </div>
                <XpProgressBar
                  currentXpIntoLevel={evaluation.completedRequiredCount}
                  requiredXpForLevel={Math.max(1, evaluation.requiredCount)}
                  animated={false}
                />
              </div>

              {enrollment && (
                <div className="rabit-ws-pill-row" style={{ justifyContent: "flex-end" }}>
                  <div style={{ minWidth: 0, flex: "1 1 180px" }}>
                    <DatePickerField
                      label="Target date"
                      value={enrollment.targetDate ?? ""}
                      onValueChange={(nextDate) =>
                        void runRoadmapAction("set_target", nextDate || null)
                      }
                    />
                  </div>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="rabit-desktop-only"
                    loading={busyAction === "restart"}
                    loadingText="Updating…"
                    onClick={() => void runRoadmapAction("restart")}
                  >
                    Restart plan
                  </Button>
                </div>
              )}
            </div>

            {/* Desktop Phase Filter Strip */}
            <div
              className="rabit-ws-pill-row rabit-learn-desktop-strip"
              style={{ flexDirection: "row" }}
              role="group"
              aria-label="Roadmap phases"
            >
              <Button
                size="sm"
                variant={activePhaseId === "all" ? "primary" : "outline"}
                onClick={() => setActivePhaseId("all")}
              >
                All phases
              </Button>
              {roadmap.phases.map((ph) => (
                <Button
                  key={ph.id}
                  size="sm"
                  variant={activePhaseId === ph.id ? "primary" : "outline"}
                  onClick={() => setActivePhaseId(ph.id)}
                >
                  {ph.order}. {ph.title}
                </Button>
              ))}
            </div>

            {/* Compact Mobile View + Phase Three-Dots Menu */}
            <div className="rabit-learn-mobile-strip">
              <div className="rabit-ws-pill-row" style={{ minWidth: 0 }}>
                <span className="rabit-ws-pill">{viewModeLabel}</span>
                <span className="rabit-ws-pill">{activePhaseLabel}</span>
              </div>
              <DropdownMenu
                align="end"
                header="View & phases"
                actions={mobileMenuActions}
                trigger={
                  <Button
                    size="sm"
                    variant="outline"
                    aria-label="Open view and phase options"
                    trailing={<Icon name="more-vertical" size={16} />}
                  >
                    Options
                  </Button>
                }
              />
            </div>
          </div>
        </div>

        {/* Completion Record Banner if 100% */}
        {evaluation.isCompleted && (
          <div className="rabit-ws-bevel">
            <div className="rabit-ws-bevel-inner rabit-ws-hero">
              <div>
                <span className="rabit-ws-kicker">Rabit learning completion record</span>
                <h2 className="rabit-ws-section-title">
                  {roadmap.title} — All required topics completed
                </h2>
                <p className="rabit-ws-subtitle">
                  Completion record denotes documented guide study (non-accredited).
                  {enrollment?.completedAt
                    ? ` Completed ${new Date(enrollment.completedAt).toLocaleDateString()}.`
                    : ""}
                </p>
              </div>
              <Link href="/learning/roadmaps">
                <Button variant="primary">Explore next roadmap</Button>
              </Link>
            </div>
          </div>
        )}

        {/* Interactive Graph / Accessible List / Milestones */}
        <div className="rabit-learn-roadmap-grid">
          <div className="rabit-ws-bevel">
            <div className="rabit-ws-bevel-inner rabit-ws-stack">
              {viewMode === "graph" && (
                <RoadmapFlowCanvas
                  roadmap={roadmap}
                  visibleNodes={visibleNodes}
                  allNodes={evaluation.nodes}
                  selectedNodeId={selectedNodeId}
                  relatedIds={relatedIds}
                  activePhaseId={activePhaseId}
                  onSelectNode={handleSelectNode}
                />
              )}

              {viewMode === "list" && (
                <div className="rabit-ws-list">
                  {visibleNodes.map((node) => (
                    <button
                      key={node.id}
                      type="button"
                      className="rabit-ws-row-card"
                      style={{ width: "100%", textAlign: "left" }}
                      onClick={() => handleSelectNode(node.id, true)}
                    >
                      <div className="rabit-ws-row-meta" style={{ flex: 1 }}>
                        <strong>{node.title}</strong>
                        <small>
                          {node.difficulty} · {node.estimatedMinutes} min
                          {node.unmetRequiredTitles.length > 0
                            ? ` · Prereqs: ${node.unmetRequiredTitles.join(", ")}`
                            : ""}
                        </small>
                      </div>
                      <span className="rabit-ws-pill">{node.state}</span>
                    </button>
                  ))}
                </div>
              )}

              {viewMode === "milestones" && (
                <div className="rabit-ws-list">
                  {roadmap.milestones.map((m) => {
                    const done = evaluation.completedMilestoneKeys.includes(m.key)
                    return (
                      <div key={m.key} className="rabit-ws-row-card">
                        <div className="rabit-ws-row-meta" style={{ flex: 1 }}>
                          <strong>{m.title}</strong>
                          <small>
                            {m.description} · +{m.xpReward} XP ·{" "}
                            {m.requiredNodeIds.length} topics
                          </small>
                        </div>
                        <span className="rabit-ws-pill">
                          {done ? "Completed" : `+${m.xpReward} XP`}
                        </span>
                      </div>
                    )
                  })}
                </div>
              )}

              {/* Mobile / Tablet Selected Topic Bar -> Opens Bottom Drawer */}
              {selectedNode && viewMode !== "milestones" && (
                <div className="rabit-learn-tablet-only rabit-ws-row-card">
                  <div className="rabit-ws-row-meta" style={{ flex: 1, minWidth: 0 }}>
                    <strong>{selectedNode.title}</strong>
                    <small>
                      {selectedNode.state.replace("_", " ")} ·{" "}
                      {selectedNode.estimatedMinutes} min · Tap canvas topic or inspect
                    </small>
                  </div>
                  <Button
                    size="sm"
                    variant="primary"
                    leading={<Icon name="book" size={16} />}
                    onClick={() => setMobileDrawerOpen(true)}
                  >
                    Read topic
                  </Button>
                </div>
              )}
            </div>
          </div>

          {/* Desktop Contextual Node Inspector */}
          <div className="rabit-ws-bevel rabit-desktop-only">
            <div className="rabit-ws-bevel-inner">
              {renderInspectorBody(true)}
            </div>
          </div>
        </div>

        {/* Mobile / Tablet Bottom Drawer Topic Reader & Inspector */}
        <Drawer
          title={selectedNode?.title ?? "Topic inspector"}
          description={
            selectedNode
              ? `${selectedNode.difficulty} · ${selectedNode.estimatedMinutes} min${
                  selectedNode.optional ? " · Optional" : ""
                }`
              : undefined
          }
          open={mobileDrawerOpen}
          onOpenChange={setMobileDrawerOpen}
        >
          {renderInspectorBody(false)}
        </Drawer>
      </div>
    </LearningShell>
  )
}
