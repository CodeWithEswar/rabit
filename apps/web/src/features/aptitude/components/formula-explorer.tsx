"use client"

import {
  DISTANCE_UNITS,
  findFormulaById,
  getUnitDefinition,
  listPublishedLessonsForTopic,
  solveBasicMotion,
  SPEED_UNITS,
  TIME_UNITS,
  tsdFormulas,
  type AnyUnit,
  type DistanceUnit,
  type SpeedUnit,
  type TimeUnit,
} from "@rabit/aptitude-engine"
import {
  Alert,
  Collapsible,
  IconButton,
  Input,
  InsetPanel,
  Popover,
  SearchInput,
  SelectField,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableRow,
  Text,
} from "@rabit/ui"
import { Icon } from "@rabit/ui/icons"
import Link from "next/link"
import { useId, useMemo, useState } from "react"
import {
  useLocalStorageValue,
  writeLocalStorageJson,
} from "../hooks/use-client-media-storage"
import { AptitudeMetric } from "./aptitude-metric"
import { KatexMath } from "./aptitude-math"

const SAVED_FORMULAS_KEY = "rabit.aptitude.saved-formulas.v1"

export function FormulaCard({ formulaId }: { formulaId: string }) {
  const formula = findFormulaById(formulaId)
  if (!formula) return null

  return (
    <InsetPanel
      className="rabit-apt-panel"
      data-testid={`formula-card-${formula.id}`}
    >
      <Stack gap={8}>
        <div className="rabit-apt-panel-head">
          <Stack gap={4}>
            <span className="rabit-algo-kicker">Formula Reference</span>
            <Text variant="small" style={{ fontWeight: 600, margin: 0 }}>
              {formula.title}
            </Text>
          </Stack>
          <span className="rabit-apt-meta">{formula.difficulty}</span>
        </div>
        <KatexMath latex={formula.latex} display />
        <Text
          variant="small"
          style={{ color: "var(--text-secondary)", margin: 0 }}
        >
          Condition: {formula.conditionSummary}
        </Text>
        <ul className="rabit-apt-formula-variables">
          {formula.variables.map((v) => (
            <li key={v.symbol}>
              <strong>{v.symbol}</strong> {v.description}
            </li>
          ))}
        </ul>
      </Stack>
    </InsetPanel>
  )
}

export function FormulaDerivation({ formulaId }: { formulaId: string }) {
  const formula = findFormulaById(formulaId)
  if (!formula) return null

  return (
    <InsetPanel
      className="rabit-apt-panel"
      data-testid={`formula-derivation-${formula.id}`}
    >
      <Stack gap={8}>
        <div className="rabit-apt-panel-head">
          <span className="rabit-algo-kicker">
            Derivation · {formula.title}
          </span>
        </div>
        {formula.derivation.map((step, idx) => (
          <div
            key={step.id}
            style={{ display: "flex", flexDirection: "column", gap: "0.3rem" }}
          >
            <Text variant="small" style={{ fontWeight: 600, margin: 0 }}>
              {idx + 1}. {step.title}
            </Text>
            <Text
              variant="small"
              style={{ color: "var(--text-secondary)", margin: 0 }}
            >
              {step.explanation}
            </Text>
            {step.latex && <KatexMath latex={step.latex} display />}
          </div>
        ))}
        {formula.assumptions.length > 0 && (
          <Text
            variant="small"
            style={{ color: "var(--text-secondary)", margin: 0 }}
          >
            Assumptions: {formula.assumptions.join(" ")}
          </Text>
        )}
      </Stack>
    </InsetPanel>
  )
}

function MotionUnitSelect<Unit extends AnyUnit>({
  label,
  unit,
  units,
  onChange,
}: {
  label: string
  unit: Unit
  units: readonly Unit[]
  onChange: (unit: Unit) => void
}) {
  return (
    <SelectField
      label={label}
      size="sm"
      value={unit}
      valueLabel={getUnitDefinition(unit).symbol}
      onValueChange={(value) => onChange(value as Unit)}
      options={units.map((value) => {
        const { label, symbol } = getUnitDefinition(value)
        return { value, label: `${label} (${symbol})` }
      })}
    />
  )
}

function MotionQuantityField<Unit extends AnyUnit>({
  label,
  value,
  onChange,
  unit,
  units,
  onUnitChange,
}: {
  label: string
  value: string
  onChange: (value: string) => void
  unit: Unit
  units: readonly Unit[]
  onUnitChange: (unit: Unit) => void
}) {
  const inputId = useId()
  return (
    <div className="apt-practice-field">
      <label htmlFor={inputId}>{label}</label>
      <div className="rabit-apt-quantity-field">
        <Input
          id={inputId}
          aria-label={`${label} value`}
          value={value}
          onChange={(event) => onChange(event.target.value)}
        />
        <MotionUnitSelect
          label={`${label} unit`}
          unit={unit}
          units={units}
          onChange={onUnitChange}
        />
      </div>
    </div>
  )
}

export function FormulaExplorer({
  formulaId = "tsd-distance",
}: {
  formulaId?: string
}) {
  const initialSolve =
    formulaId === "tsd-speed"
      ? "speed"
      : formulaId === "tsd-time"
        ? "time"
        : "distance"

  const [solveFor, setSolveFor] = useState<"distance" | "speed" | "time">(
    initialSolve,
  )
  const [distance, setDistance] = useState("150")
  const [distanceUnit, setDistanceUnit] = useState<DistanceUnit>("km")
  const [speed, setSpeed] = useState("60")
  const [speedUnit, setSpeedUnit] = useState<SpeedUnit>("kmph")
  const [time, setTime] = useState("2.5")
  const [timeUnit, setTimeUnit] = useState<TimeUnit>("h")

  const outcome = useMemo(
    () =>
      solveBasicMotion({
        solveFor,
        distance: solveFor === "distance" ? undefined : distance,
        distanceUnit,
        speed: solveFor === "speed" ? undefined : speed,
        speedUnit,
        time: solveFor === "time" ? undefined : time,
        timeUnit,
      }),
    [solveFor, distance, distanceUnit, speed, speedUnit, time, timeUnit],
  )

  return (
    <div
      className="rabit-apt-frame rabit-apt-wide-embed rabit-apt-calculator"
      data-testid="apt-formula-explorer"
    >
      <InsetPanel className="rabit-apt-panel">
        <Stack gap={12}>
          <div className="rabit-apt-calculator-head">
            <header>
              <h2 className="rabit-apt-section-title">
                Speed, distance &amp; time calculator
              </h2>
              <p className="rabit-apt-meta">
                Enter two values to calculate the third.
              </p>
            </header>
            <div className="rabit-apt-calculator-settings">
              <div className="apt-practice-field">
                <span>Solve for</span>
                <SelectField
                  label="Solve for"
                  size="sm"
                  value={solveFor}
                  onValueChange={(value) =>
                    setSolveFor(value as typeof solveFor)
                  }
                  options={[
                    { value: "distance", label: "Distance" },
                    { value: "speed", label: "Speed" },
                    { value: "time", label: "Time" },
                  ]}
                />
              </div>
              <div className="apt-practice-field">
                <span>Result unit</span>
                {solveFor === "distance" && (
                  <MotionUnitSelect
                    label="Output distance unit"
                    unit={distanceUnit}
                    onChange={setDistanceUnit}
                    units={DISTANCE_UNITS}
                  />
                )}
                {solveFor === "speed" && (
                  <MotionUnitSelect
                    label="Output speed unit"
                    unit={speedUnit}
                    onChange={setSpeedUnit}
                    units={SPEED_UNITS}
                  />
                )}
                {solveFor === "time" && (
                  <MotionUnitSelect
                    label="Output time unit"
                    unit={timeUnit}
                    onChange={setTimeUnit}
                    units={TIME_UNITS}
                  />
                )}
              </div>
            </div>
          </div>

          <div className="rabit-apt-calculator-fields">
            {solveFor !== "distance" && (
              <MotionQuantityField
                label="Distance"
                value={distance}
                onChange={setDistance}
                unit={distanceUnit}
                onUnitChange={setDistanceUnit}
                units={DISTANCE_UNITS}
              />
            )}
            {solveFor !== "speed" && (
              <MotionQuantityField
                label="Speed"
                value={speed}
                onChange={setSpeed}
                unit={speedUnit}
                onUnitChange={setSpeedUnit}
                units={SPEED_UNITS}
              />
            )}
            {solveFor !== "time" && (
              <MotionQuantityField
                label="Time"
                value={time}
                onChange={setTime}
                unit={timeUnit}
                onUnitChange={setTimeUnit}
                units={TIME_UNITS}
              />
            )}
          </div>

          {outcome.status !== "valid" || !outcome.solution ? (
            <Alert title="Invalid motion calculation">{outcome.message}</Alert>
          ) : (
            <Stack gap={8}>
              <dl className="rabit-apt-metrics">
                <AptitudeMetric
                  label={`Calculated ${solveFor}`}
                  value={
                    <span data-testid="apt-fe-result">
                      {outcome.solution.answer.isApproximate ? "≈ " : ""}
                      {outcome.solution.answer.formatted}
                    </span>
                  }
                />
                <AptitudeMetric
                  label="Exact rational"
                  value={outcome.solution.answer.value.exactString}
                />
                {outcome.solution.answer.alternateDisplays?.[0] && (
                  <AptitudeMetric
                    label={outcome.solution.answer.alternateDisplays[0].label}
                    value={outcome.solution.answer.alternateDisplays[0].text}
                  />
                )}
              </dl>
              <Collapsible
                label="Calculation steps"
                className="rabit-apt-card-disclosure"
              >
                <Stack gap={8}>
                  {outcome.solution.steps.map((s) => (
                    <div
                      key={s.id}
                      style={{
                        display: "flex",
                        flexDirection: "column",
                        gap: "0.2rem",
                      }}
                    >
                      <Text
                        variant="small"
                        style={{ fontWeight: 600, margin: 0 }}
                      >
                        {s.title}
                      </Text>
                      {s.latex && (
                        <div
                          className="rabit-apt-scroll-x"
                          data-native-scrollbar="compact"
                        >
                          <KatexMath latex={s.latex} />
                        </div>
                      )}
                    </div>
                  ))}
                </Stack>
              </Collapsible>
            </Stack>
          )}
        </Stack>
      </InsetPanel>
    </div>
  )
}

export function FormulaLibraryView() {
  const [query, setQuery] = useState("")
  const [difficulty, setDifficulty] = useState("all")
  const [sortBy, setSortBy] = useState<"default" | "name" | "difficulty">(
    "default",
  )
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const rawSavedIds = useLocalStorageValue(SAVED_FORMULAS_KEY, "[]")
  const savedIds = useMemo(() => {
    try {
      const parsed = JSON.parse(rawSavedIds)
      return Array.isArray(parsed)
        ? parsed.filter((x): x is string => typeof x === "string")
        : []
    } catch {
      return []
    }
  }, [rawSavedIds])

  const toggleSave = (formulaId: string) => {
    const next = savedIds.includes(formulaId)
      ? savedIds.filter((id) => id !== formulaId)
      : [...savedIds, formulaId]
    writeLocalStorageJson(SAVED_FORMULAS_KEY, next)
  }

  const copyLatex = async (formulaId: string, latex: string) => {
    try {
      await navigator.clipboard.writeText(latex)
      setCopiedId(formulaId)
      setTimeout(() => setCopiedId(null), 1500)
    } catch {
      // Fallback ignored
    }
  }

  const lessonsById = useMemo(
    () =>
      new Map(
        listPublishedLessonsForTopic("time-speed-distance").map((l) => [
          l.id,
          l,
        ]),
      ),
    [],
  )

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    const items = tsdFormulas.filter(
      (f) =>
        (difficulty === "all" || f.difficulty === difficulty) &&
        (!q ||
          f.title.toLowerCase().includes(q) ||
          f.conditionSummary.toLowerCase().includes(q) ||
          f.variables.some((v) => v.description.toLowerCase().includes(q))),
    )
    if (sortBy === "name") {
      return [...items].sort((a, b) => a.title.localeCompare(b.title))
    }
    if (sortBy === "difficulty") {
      const rank = { beginner: 1, intermediate: 2, advanced: 3 }
      return [...items].sort(
        (a, b) =>
          rank[a.difficulty] - rank[b.difficulty] ||
          a.title.localeCompare(b.title),
      )
    }
    return items
  }, [query, difficulty, sortBy])

  return (
    <Stack gap={16}>
      <FormulaExplorer formulaId="tsd-distance" />

      <InsetPanel className="rabit-apt-panel">
        <Stack gap={12}>
          <div className="rabit-apt-panel-head">
            <h2 className="rabit-apt-section-title">Formula reference</h2>
            <span className="rabit-apt-meta">
              {filtered.length} of {tsdFormulas.length} formulas
            </span>
          </div>
          <div className="rabit-apt-formula-search">
            <SearchInput
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search formulas…"
              aria-label="Search formulas"
            />
            <Popover
              align="end"
              className="apt-practice-options"
              trigger={
                <IconButton label="Formula filters">
                  <Icon name="sort" size={16} />
                </IconButton>
              }
            >
              <Stack gap={12}>
                <div className="apt-practice-field">
                  <span>Difficulty</span>
                  <SelectField
                    size="sm"
                    label="Difficulty"
                    value={difficulty}
                    onValueChange={setDifficulty}
                    options={[
                      { value: "all", label: "All difficulties" },
                      { value: "beginner", label: "Beginner" },
                      { value: "intermediate", label: "Intermediate" },
                      { value: "advanced", label: "Advanced" },
                    ]}
                  />
                </div>
                <div className="apt-practice-field">
                  <span>Sort by</span>
                  <SelectField
                    size="sm"
                    label="Sort formulas by"
                    value={sortBy}
                    onValueChange={(value) => setSortBy(value as typeof sortBy)}
                    options={[
                      { value: "default", label: "Curriculum order" },
                      { value: "name", label: "Alphabetical" },
                      { value: "difficulty", label: "Difficulty" },
                    ]}
                  />
                </div>
              </Stack>
            </Popover>
          </div>

          {filtered.length === 0 ? (
            <p className="rabit-apt-meta" role="status">
              No formulas match your search and filters.
            </p>
          ) : (
            <Table
              label="Time, Speed and Distance Formula Library"
              className="rabit-apt-formula-table"
              role="table"
            >
              <TableHeader role="rowgroup">
                <TableRow role="row">
                  <TableCell header role="columnheader">
                    Concept
                  </TableCell>
                  <TableCell header role="columnheader">
                    Formula
                  </TableCell>
                  <TableCell header role="columnheader">
                    Condition
                  </TableCell>
                  <TableCell header role="columnheader">
                    Lesson
                  </TableCell>
                  <TableCell header role="columnheader">
                    Actions
                  </TableCell>
                </TableRow>
              </TableHeader>
              <TableBody role="rowgroup">
                {filtered.map((formula) => {
                  const primaryLessonId = formula.relatedLessonIds[0]
                  const lesson = primaryLessonId
                    ? lessonsById.get(primaryLessonId)
                    : undefined
                  const isSaved = savedIds.includes(formula.id)
                  return (
                    <TableRow key={formula.id} id={formula.id} role="row">
                      <TableCell role="cell">
                        <Stack gap={4}>
                          <strong>{formula.title}</strong>
                          <span className="rabit-apt-meta">
                            {formula.difficulty}
                          </span>
                        </Stack>
                      </TableCell>
                      <TableCell role="cell">
                        <div
                          className="rabit-apt-scroll-x"
                          data-native-scrollbar="compact"
                        >
                          <KatexMath latex={formula.latex} />
                        </div>
                      </TableCell>
                      <TableCell role="cell">
                        {formula.conditionSummary}
                      </TableCell>
                      <TableCell role="cell">
                        {lesson ? (
                          <Link
                            href={lesson.href}
                            style={{
                              color: "var(--foreground)",
                              fontWeight: 500,
                            }}
                          >
                            {lesson.title}
                          </Link>
                        ) : (
                          "—"
                        )}
                      </TableCell>
                      <TableCell role="cell">
                        <div className="apt-practice-actions">
                          <IconButton
                            onClick={() =>
                              void copyLatex(formula.id, formula.latex)
                            }
                            label={
                              copiedId === formula.id
                                ? "Copied LaTeX"
                                : `Copy ${formula.title} LaTeX`
                            }
                          >
                            <Icon
                              name={copiedId === formula.id ? "check" : "copy"}
                              size={12}
                            />
                          </IconButton>
                          <IconButton
                            variant={isSaved ? "secondary" : "ghost"}
                            onClick={() => toggleSave(formula.id)}
                            aria-pressed={isSaved}
                            label={`Save ${formula.title} formula`}
                          >
                            <Icon
                              name={isSaved ? "check" : "bookmark"}
                              size={16}
                            />
                          </IconButton>
                        </div>
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          )}
        </Stack>
      </InsetPanel>
    </Stack>
  )
}
