"use client"

import {
  findFormulaById,
  TSD_TOPIC_BASE_PATH,
} from "@rabit/aptitude-engine"
import { Badge, Button, InsetPanel, Stack, Text } from "@rabit/ui"
import Link from "next/link"
import { useMemo } from "react"
import { useLocalStorageValue } from "../hooks/use-client-media-storage"
import { KatexMath } from "./aptitude-math"

interface PracticeAttemptPreview {
  id: string
  at: string
  mode: string
  scorePercent: number
  correctCount: number
  totalQuestions: number
}

export function AptitudeLocalActivityPanel() {
  const rawSaved = useLocalStorageValue("rabit.aptitude.saved-formulas.v1", "[]")
  const rawHistory = useLocalStorageValue("rabit.aptitude.practice-history.v1", "[]")

  const savedFormulaIds = useMemo(() => {
    try {
      const parsed = JSON.parse(rawSaved)
      return Array.isArray(parsed)
        ? parsed.filter((x): x is string => typeof x === "string")
        : []
    } catch {
      return []
    }
  }, [rawSaved])

  const attempts = useMemo(() => {
    try {
      const parsed = JSON.parse(rawHistory)
      return Array.isArray(parsed)
        ? (parsed.slice(0, 5) as PracticeAttemptPreview[])
        : []
    } catch {
      return []
    }
  }, [rawHistory])

  const savedFormulas = savedFormulaIds.flatMap((id) => {
    const f = findFormulaById(id)
    return f ? [f] : []
  })

  return (
    <div className="rabit-apt-controls-grid" data-testid="apt-local-activity">
      <InsetPanel className="rabit-apt-panel">
        <Stack gap={8}>
          <div className="rabit-apt-panel-head">
            <span className="rabit-algo-kicker">Saved Formulas</span>
            <Badge tone="note">{savedFormulas.length}</Badge>
          </div>
          {savedFormulas.length === 0 ? (
            <Text variant="small" style={{ color: "var(--text-secondary)", margin: 0 }}>
              No formulas bookmarked yet. Save key equations inside the Formula Reference.
            </Text>
          ) : (
            <Stack gap={8}>
              {savedFormulas.slice(0, 4).map((f) => (
                <div key={f.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.5rem" }}>
                  <span style={{ fontSize: "0.85rem", fontWeight: 500 }}>{f.title}</span>
                  <KatexMath latex={f.latex} />
                </div>
              ))}
            </Stack>
          )}
          <div>
            <Button asChild size="xs" variant="secondary">
              <Link href={`${TSD_TOPIC_BASE_PATH}/formulas`}>Open Formula Reference</Link>
            </Button>
          </div>
        </Stack>
      </InsetPanel>

      <InsetPanel className="rabit-apt-panel">
        <Stack gap={8}>
          <div className="rabit-apt-panel-head">
            <span className="rabit-algo-kicker">Recent Practice History</span>
            <Badge tone="note">{attempts.length}</Badge>
          </div>
          {attempts.length === 0 ? (
            <Text variant="small" style={{ color: "var(--text-secondary)", margin: 0 }}>
              No practice sessions recorded yet. Complete a session to view real scores.
            </Text>
          ) : (
            <Stack gap={8}>
              {attempts.map((a) => (
                <div key={a.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.5rem" }}>
                  <Badge tone="note">{a.mode}</Badge>
                  <span style={{ fontSize: "0.85rem", fontWeight: 600 }}>
                    {a.correctCount}/{a.totalQuestions} ({a.scorePercent}%)
                  </span>
                </div>
              ))}
            </Stack>
          )}
          <div>
            <Button asChild size="xs" variant="secondary">
              <Link href={`${TSD_TOPIC_BASE_PATH}/practice`}>Start Practice</Link>
            </Button>
          </div>
        </Stack>
      </InsetPanel>
    </div>
  )
}
