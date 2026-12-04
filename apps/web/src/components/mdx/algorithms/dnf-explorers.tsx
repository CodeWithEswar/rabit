"use client"

import {
  applyUniversalEvent,
  computeDNFTheoreticalMetrics,
  DNF_COMPLEXITY_TABLE,
  dutchNationalFlagAlgorithm,
  generateExecutionTrace,
  quickSortAlgorithm,
  type DNFInput,
  type DNFVisualizationState,
  type UniversalVisualizationState,
} from "@rabit/algorithm-engine"
import { Badge, Button, Card, InsetPanel, Text } from "@rabit/ui"
import { useMemo, useState } from "react"

function useDnfTrace(input: Partial<DNFInput>) {
  const computed = useMemo(() => {
    const out = generateExecutionTrace(dutchNationalFlagAlgorithm, input)
    if (!out.ok) {
      return { states: [] as UniversalVisualizationState[], totalSteps: 0 }
    }
    const states: UniversalVisualizationState[] = [out.trace.initialState]
    let cur = out.trace.initialState
    for (const ev of out.trace.events) {
      cur = applyUniversalEvent(cur, ev)
      states.push(cur)
    }
    return { states, totalSteps: states.length }
  }, [input])

  const [stepIdx, setStepIdx] = useState(0)
  const bounded = computed.totalSteps > 0 ? Math.min(stepIdx, computed.totalSteps - 1) : 0
  const state = computed.states[bounded]
  const dnf = state?.dnfState as DNFVisualizationState | undefined
  const finalDnf = computed.states[computed.totalSteps - 1]?.dnfState as
    | DNFVisualizationState
    | undefined

  return {
    totalSteps: computed.totalSteps,
    stepIdx: bounded,
    setStepIdx,
    dnf,
    finalDnf,
  }
}

export function DnfPointerExplorer() {
  const [preset, setPreset] = useState<"classic" | "counterexample" | "signed">("classic")
  const traceInput = useMemo<Partial<DNFInput>>(() => {
    if (preset === "counterexample") {
      return { mode: "sort-three-values", variant: "canonical", values: [1, 2, 0], pivot: 1 }
    }
    if (preset === "signed") {
      return {
        mode: "partition-around-pivot",
        variant: "canonical",
        values: [-3, 5, 0, -1, 5, 8, -7],
        pivot: 0,
      }
    }
    return {
      mode: "sort-three-values",
      variant: "canonical",
      values: [2, 0, 2, 1, 1, 0],
      pivot: 1,
    }
  }, [preset])

  const { totalSteps, stepIdx, setStepIdx, dnf } = useDnfTrace(traceInput)

  return (
    <Card>
      <div style={{ padding: "0.95rem", display: "grid", gap: "0.75rem" }}>
        <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap", justifyContent: "space-between" }}>
          <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap" }}>
            <Button
              size="sm"
              variant={preset === "classic" ? "primary" : "outline"}
              onClick={() => {
                setPreset("classic")
                setStepIdx(0)
              }}
            >
              Classic [2,0,2,1,1,0]
            </Button>
            <Button
              size="sm"
              variant={preset === "counterexample" ? "primary" : "outline"}
              onClick={() => {
                setPreset("counterexample")
                setStepIdx(0)
              }}
            >
              Mid Rule [1,2,0]
            </Button>
            <Button
              size="sm"
              variant={preset === "signed" ? "primary" : "outline"}
              onClick={() => {
                setPreset("signed")
                setStepIdx(0)
              }}
            >
              Signed p=0 [-3,5,0,-1,5,8,-7]
            </Button>
          </div>
          <div style={{ display: "flex", gap: "0.4rem", alignItems: "center" }}>
            <Button
              size="sm"
              variant="outline"
              disabled={stepIdx === 0}
              onClick={() => setStepIdx((s) => Math.max(0, s - 1))}
            >
              Prev
            </Button>
            <Badge tone="note">
              Step {stepIdx} / {Math.max(0, totalSteps - 1)}
            </Badge>
            <Button
              size="sm"
              variant="outline"
              disabled={stepIdx >= totalSteps - 1}
              onClick={() => setStepIdx((s) => Math.min(totalSteps - 1, s + 1))}
            >
              Next
            </Button>
          </div>
        </div>

        {dnf && (
          <>
            <div style={{ display: "flex", gap: "0.45rem", overflowX: "auto", paddingBottom: "0.2rem" }}>
              {dnf.elements.map((el, idx) => {
                const band =
                  idx < dnf.low
                    ? "<p"
                    : idx < dnf.mid
                      ? "=p"
                      : idx <= dnf.high && dnf.phase !== "completed"
                        ? "?"
                        : ">p"
                const ptrs: string[] = []
                if (dnf.low === idx) ptrs.push("low")
                if (dnf.mid === idx) ptrs.push("mid")
                if (dnf.high === idx) ptrs.push("high")
                return (
                  <InsetPanel key={`${el.id}-${idx}`} style={{ minWidth: "56px", padding: "0.45rem", textAlign: "center" }}>
                    <div style={{ fontSize: "0.66rem", color: "var(--text-secondary)" }}>{band}</div>
                    <strong style={{ fontSize: "0.95rem" }}>{el.value}</strong>
                    <div style={{ fontSize: "0.66rem", color: "var(--text-secondary)" }}>
                      [{idx}] {dnf.elementTags[el.id]}
                    </div>
                    {ptrs.length > 0 && (
                      <Badge tone="information">{ptrs.join("=")}</Badge>
                    )}
                  </InsetPanel>
                )
              })}
            </div>
            <InsetPanel style={{ padding: "0.6rem 0.75rem" }}>
              <Text variant="body" style={{ fontSize: "0.84rem" }}>
                <strong>
                  low={dnf.low}, mid={dnf.mid}, high={dnf.high}
                </strong>{" "}
                — {dnf.lastOperationDetails?.detail ?? "Ready to scan."}
              </Text>
            </InsetPanel>
          </>
        )}
      </div>
    </Card>
  )
}

export function DnfInvariantExplorer() {
  const input = useMemo<Partial<DNFInput>>(
    () => ({ mode: "sort-three-values", variant: "canonical", values: [2, 1, 0, 2, 0, 1], pivot: 1 }),
    [],
  )
  const { totalSteps, stepIdx, setStepIdx, dnf } = useDnfTrace(input)

  return (
    <Card>
      <div style={{ padding: "0.95rem", display: "grid", gap: "0.7rem" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.5rem", flexWrap: "wrap" }}>
          <Text variant="body" style={{ fontSize: "0.88rem", fontWeight: 700 }}>
            Live Loop Invariant Inspector (U = high - mid + 1)
          </Text>
          <div style={{ display: "flex", gap: "0.4rem" }}>
            <Button size="sm" variant="outline" disabled={stepIdx === 0} onClick={() => setStepIdx((s) => Math.max(0, s - 1))}>
              Back
            </Button>
            <Button size="sm" variant="outline" disabled={stepIdx >= totalSteps - 1} onClick={() => setStepIdx((s) => Math.min(totalSteps - 1, s + 1))}>
              Advance
            </Button>
          </div>
        </div>
        {dnf?.invariant && (
          <div style={{ display: "grid", gap: "0.35rem" }}>
            {dnf.invariant.checks.map((chk) => (
              <InsetPanel key={chk.label} style={{ padding: "0.45rem 0.65rem" }}>
                <div style={{ display: "flex", justifyContent: "space-between", gap: "0.5rem", alignItems: "center" }}>
                  <Text variant="caption" style={{ fontSize: "0.8rem" }}>{chk.label}</Text>
                  <Badge tone={chk.holds ? "success" : "danger"}>{chk.detail}</Badge>
                </div>
              </InsetPanel>
            ))}
          </div>
        )}
      </div>
    </Card>
  )
}

export function DnfStabilityExplorer() {
  const rows = useMemo(() => {
    const baseValues = [2, 2, 0]
    const variants = ["canonical", "counting-overwrite", "stable-buckets"] as const
    return variants.map((variant) => {
      const out = generateExecutionTrace(dutchNationalFlagAlgorithm, {
        mode: "sort-three-values",
        variant,
        values: baseValues,
        pivot: 1,
      })
      const finalDnf = out.ok ? out.trace.finalState.dnfState! : null
      return {
        variant,
        tags: finalDnf
          ? finalDnf.elements.map((el) => finalDnf.elementTags[el.id] ?? `${el.value}`)
          : [],
        note:
          variant === "canonical"
            ? "Unstable: non-adjacent swap reverses 2a and 2b -> [0, 2b, 2a]"
            : variant === "counting-overwrite"
              ? "Identity lost: writes fresh scalar values without preserving elements"
              : "Stable: preserves original relative order [0, 2a, 2b] using O(n) buckets",
      }
    })
  }, [])

  return (
    <Card>
      <div style={{ padding: "0.95rem", display: "grid", gap: "0.55rem" }}>
        <Text variant="body" style={{ fontSize: "0.88rem", fontWeight: 700 }}>
          Stability Contrast on Input [2a, 2b, 0]
        </Text>
        {rows.map((row) => (
          <InsetPanel key={row.variant} style={{ padding: "0.55rem 0.75rem" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.5rem", flexWrap: "wrap" }}>
              <strong style={{ fontSize: "0.84rem" }}>{row.variant}</strong>
              <Badge tone={row.variant === "stable-buckets" ? "success" : "warning"}>
                [{row.tags.join(", ")}]
              </Badge>
            </div>
            <Text variant="caption" style={{ fontSize: "0.78rem", color: "var(--text-secondary)" }}>
              {row.note}
            </Text>
          </InsetPanel>
        ))}
      </div>
    </Card>
  )
}

export function DnfComplexityExplorer() {
  const [less, setLess] = useState(2)
  const [equal, setEqual] = useState(2)
  const [greater, setGreater] = useState(2)
  const t = computeDNFTheoreticalMetrics(less, equal, greater)

  return (
    <Card>
      <div style={{ padding: "0.95rem", display: "grid", gap: "0.7rem" }}>
        <div style={{ display: "flex", gap: "0.65rem", flexWrap: "wrap" }}>
          <Button size="sm" variant="outline" onClick={() => { setLess(2); setEqual(2); setGreater(2) }}>
            Balanced (2,2,2)
          </Button>
          <Button size="sm" variant="outline" onClick={() => { setLess(6); setEqual(0); setGreater(0) }}>
            All Less (6,0,0)
          </Button>
          <Button size="sm" variant="outline" onClick={() => { setLess(0); setEqual(6); setGreater(0) }}>
            All Equal (0,6,0)
          </Button>
          <Button size="sm" variant="outline" onClick={() => { setLess(0); setEqual(0); setGreater(6) }}>
            All Greater (0,0,6)
          </Button>
        </div>
        <div className="rabit-algo-stat-grid">
          <div className="rabit-algo-stat-card">
            <span className="rabit-algo-kicker">Iterations (n)</span>
            <strong>{t.iterations}</strong>
          </div>
          <div className="rabit-algo-stat-card">
            <span className="rabit-algo-kicker">Value cmp (2n - L)</span>
            <strong>{t.valueComparisons}</strong>
          </div>
          <div className="rabit-algo-stat-card">
            <span className="rabit-algo-kicker">Pointer moves (n + L)</span>
            <strong>{t.pointerUpdates}</strong>
          </div>
          <div className="rabit-algo-stat-card">
            <span className="rabit-algo-kicker">Max swaps (L + G)</span>
            <strong>{t.maxPossibleSwapsBound}</strong>
          </div>
        </div>
        <div style={{ overflowX: "auto" }}>
          <table className="rabit-tp-candidate-table">
            <thead>
              <tr>
                <th>Approach</th>
                <th>Time</th>
                <th>Aux Space</th>
                <th>Stable</th>
              </tr>
            </thead>
            <tbody>
              {DNF_COMPLEXITY_TABLE.map((r) => (
                <tr key={r.approach}>
                  <td>{r.approach}</td>
                  <td>{r.timeComplexity}</td>
                  <td>{r.auxiliarySpace}</td>
                  <td>{r.stable}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </Card>
  )
}

export function DnfMemoryExplorer() {
  const addresses = [2, 0, 2, 1, 1, 0].map((v, i) => ({
    index: i,
    value: v,
    addr: `0x${(0x1000 + i * 4).toString(16).toUpperCase()}`,
  }))
  return (
    <Card>
      <div style={{ padding: "0.95rem", display: "grid", gap: "0.55rem" }}>
        <Text variant="body" style={{ fontSize: "0.86rem" }}>
          Simulated contiguous 4-byte word addresses alongside 4 fixed Θ(1) scalar registers (
          <code>low</code>, <code>mid</code>, <code>high</code>, <code>temp</code>):
        </Text>
        <div style={{ display: "flex", gap: "0.45rem", flexWrap: "wrap" }}>
          {addresses.map((slot) => (
            <InsetPanel key={slot.index} style={{ padding: "0.4rem 0.55rem", minWidth: "74px", textAlign: "center" }}>
              <div style={{ fontSize: "0.68rem", color: "var(--text-secondary)" }}>{slot.addr}</div>
              <strong>{slot.value}</strong>
              <div style={{ fontSize: "0.68rem", color: "var(--text-secondary)" }}>[{slot.index}]</div>
            </InsetPanel>
          ))}
        </div>
      </div>
    </Card>
  )
}

export function DnfComparisonWorkspace() {
  const sample = useMemo(() => [2, 1, 0, 2, 0, 1, 2, 0], [])
  const rows = useMemo(() => {
    return (["canonical", "counting-overwrite", "stable-buckets"] as const).map((variant) => {
      const out = generateExecutionTrace(dutchNationalFlagAlgorithm, {
        mode: "sort-three-values",
        variant,
        values: sample,
        pivot: 1,
      })
      const m = out.ok ? out.trace.finalState.dnfState!.metrics : null
      return {
        variant,
        reads: m?.totalReads ?? 0,
        writes: m?.writes ?? 0,
        swaps: m?.physicalSwaps ?? 0,
        skips: m?.skippedSelfSwaps ?? 0,
        cmps: m?.totalValueComparisons ?? 0,
      }
    })
  }, [sample])

  return (
    <div style={{ overflowX: "auto" }}>
      <table className="rabit-tp-candidate-table">
        <thead>
          <tr>
            <th>Variant</th>
            <th>Reads</th>
            <th>Writes</th>
            <th>Phys Swaps</th>
            <th>Self Skips</th>
            <th>Value Cmp</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.variant}>
              <td>{r.variant}</td>
              <td>{r.reads}</td>
              <td>{r.writes}</td>
              <td>{r.swaps}</td>
              <td>{r.skips}</td>
              <td>{r.cmps}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export function DnfQuickSortExplorer() {
  const [dataset, setDataset] = useState<"constant" | "dupHeavy">("constant")
  const comparison = useMemo(() => {
    const values =
      dataset === "constant"
        ? [5, 5, 5, 5, 5, 5, 5, 5]
        : [5, 5, 2, 5, 8, 5, 1, 5]
    return (["last", "three-way"] as const).map((strategy) => {
      const out = generateExecutionTrace(
        quickSortAlgorithm,
        { values },
        { variant: strategy },
      )
      const m = out.ok ? out.trace.finalMetrics : null
      return {
        strategy,
        comparisons: m?.comparisons ?? 0,
        swaps: m?.swaps ?? 0,
        partitions: m?.completedPartitions ?? 0,
        depth: m?.maxRecursionDepth ?? 0,
      }
    })
  }, [dataset])

  return (
    <Card>
      <div style={{ padding: "0.95rem", display: "grid", gap: "0.65rem" }}>
        <div style={{ display: "flex", gap: "0.45rem", flexWrap: "wrap" }}>
          <Button
            size="sm"
            variant={dataset === "constant" ? "primary" : "outline"}
            onClick={() => setDataset("constant")}
          >
            All Equal [5,5,5,5,5,5,5,5]
          </Button>
          <Button
            size="sm"
            variant={dataset === "dupHeavy" ? "primary" : "outline"}
            onClick={() => setDataset("dupHeavy")}
          >
            Duplicate Heavy [5,5,2,5,8,5,1,5]
          </Button>
        </div>
        <div style={{ overflowX: "auto" }}>
          <table className="rabit-tp-candidate-table">
            <thead>
              <tr>
                <th>Quick Sort Strategy</th>
                <th>Partitions</th>
                <th>Comparisons</th>
                <th>Swaps</th>
                <th>Max Stack Depth</th>
              </tr>
            </thead>
            <tbody>
              {comparison.map((row) => (
                <tr key={row.strategy}>
                  <td>{row.strategy}</td>
                  <td>{row.partitions}</td>
                  <td>{row.comparisons}</td>
                  <td>{row.swaps}</td>
                  <td>{row.depth}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </Card>
  )
}
