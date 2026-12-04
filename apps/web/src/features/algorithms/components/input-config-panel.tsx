"use client"

import {
  DEFAULT_EXECUTION_LIMITS,
  findFirstUnsortedViolation,
  generatePresetArray,
  INPUT_PRESET_DEFINITIONS,
  isSupportedBinarySearchCombination,
  normalizeBinarySearchMode,
  parseNumericArrayText,
  resolveJumpSize,
  sortValuesAscending,
  validateCountingRange,
  type AlgorithmVariantOption,
  type BinarySearchImplementation,
  type InputPresetId,
  type JumpStrategy,
} from "@rabit/algorithm-engine"
import { Button, DropdownMenu, IconButton, InlineMessage, Input, SelectField } from "@rabit/ui"
import { Icon } from "@rabit/ui/icons"
import Link from "next/link"
import { useState } from "react"

export function InputConfigPanel({
  values,
  defaultValues,
  seed,
  variants,
  selectedVariant,
  variantLabel = "Algorithm variant",
  targetValue,
  defaultTargetValue,
  targetLabel = "Target value",
  supportedPresets,
  maxLength = DEFAULT_EXECUTION_LIMITS.maxArrayLength,
  minLength = DEFAULT_EXECUTION_LIMITS.minArrayLength,
  minValue = -999,
  maxValue = 999,
  maxRange,
  integerOnly = false,
  requireSorted = false,
  linearSearchHref,
  implementation,
  implementationOptions,
  direction,
  directionOptions,
  strideValue,
  minStride = 1,
  maxStride = 128,
  insertionConfig,
  deletionConfig,
  jumpStrategy,
  jumpSizeValue,
  secondaryActions,
  embedded = false,
  generating,
  onChangeVariant,
  onChangeImplementation,
  onChangeDirection,
  onChangeStride,
  onChangeInsertionConfig,
  onChangeDeletionConfig,
  onChangeJumpSize,
  onDraftChange,
  onTargetDraftChange,
  onSortInput,
  onPresetGenerated,
  onGenerateTrace,
  onCancelGeneration,
}: {
  values: readonly number[]
  defaultValues: readonly number[]
  seed: number
  variants?: readonly AlgorithmVariantOption[]
  selectedVariant?: string
  variantLabel?: string
  targetValue?: number
  defaultTargetValue?: number
  targetLabel?: string
  supportedPresets: readonly InputPresetId[]
  maxLength?: number
  minLength?: number
  minValue?: number
  maxValue?: number
  maxRange?: number
  integerOnly?: boolean
  requireSorted?: boolean
  linearSearchHref?: string
  implementation?: BinarySearchImplementation
  implementationOptions?: readonly { value: string; label: string }[]
  direction?: string
  directionOptions?: readonly { value: string; label: string }[]
  strideValue?: number
  minStride?: number
  maxStride?: number
  insertionConfig?: {
    capacity: number
    insertionIndex: number
    insertionValue: number
    maxCapacity: number
    positionPreset: "beginning" | "middle" | "end" | "custom"
  }
  deletionConfig?: {
    capacity: number
    maxCapacity: number
    deletionMode: "index" | "first-occurrence" | "all-occurrences"
    deletionIndex: number
    targetValue: number
    shrinkPolicy: "disabled" | "quarter-full"
    positionPreset: "beginning" | "middle" | "end" | "custom"
  }
  jumpStrategy?: JumpStrategy
  jumpSizeValue?: number
  secondaryActions?: readonly {
    id: string
    label: string
    onSelect: () => void
  }[]
  embedded?: boolean
  generating: boolean
  onChangeVariant?: (variantId: string) => void
  onChangeImplementation?: (next: BinarySearchImplementation) => void
  onChangeDirection?: (next: string) => void
  onChangeStride?: (nextStride: number) => void
  onChangeInsertionConfig?: (next: {
    capacity: number
    insertionIndex: number
    insertionValue: number
    positionPreset: "beginning" | "middle" | "end" | "custom"
  }) => void
  onChangeDeletionConfig?: (next: {
    capacity: number
    deletionMode: "index" | "first-occurrence" | "all-occurrences"
    deletionIndex: number
    targetValue: number
    shrinkPolicy: "disabled" | "quarter-full"
    positionPreset: "beginning" | "middle" | "end" | "custom"
  }) => void
  onChangeJumpSize?: (nextJumpSize: number) => void
  onDraftChange: (nextValues: number[], nextSeed: number) => void
  onTargetDraftChange?: (nextTarget: number) => void
  onSortInput?: (sortedValues: number[]) => void
  onPresetGenerated?: (presetId: InputPresetId, generated: number[]) => void
  onGenerateTrace: (
    validatedValues: number[],
    nextSeed: number,
    validatedTarget?: number,
    validatedJumpSize?: number,
  ) => void
  onCancelGeneration: () => void
}) {
  const [rawText, setRawText] = useState(values.join(", "))
  const [targetText, setTargetText] = useState(
    targetValue !== undefined ? String(targetValue) : "",
  )
  const [prevTargetProp, setPrevTargetProp] = useState(targetValue)
  if (targetValue !== undefined && targetValue !== prevTargetProp) {
    setPrevTargetProp(targetValue)
    if (Number(targetText.trim()) !== targetValue || targetText.trim() === "") {
      setTargetText(String(targetValue))
    }
  }
  const derivedJumpSize =
    values.length > 0 ? Math.max(1, Math.floor(Math.sqrt(values.length))) : null
  const [jumpText, setJumpText] = useState(
    jumpSizeValue !== undefined
      ? String(jumpSizeValue)
      : derivedJumpSize !== null
        ? String(derivedJumpSize)
        : "",
  )
  const [prevJumpProp, setPrevJumpProp] = useState(jumpSizeValue)
  if (jumpSizeValue !== undefined && jumpSizeValue !== prevJumpProp) {
    setPrevJumpProp(jumpSizeValue)
    setJumpText(String(jumpSizeValue))
  }
  const [strideText, setStrideText] = useState(
    strideValue !== undefined ? String(strideValue) : "1",
  )
  const [prevStrideProp, setPrevStrideProp] = useState(strideValue)
  if (strideValue !== undefined && strideValue !== prevStrideProp) {
    setPrevStrideProp(strideValue)
    setStrideText(String(strideValue))
  }
  const [insCapacityText, setInsCapacityText] = useState(
    insertionConfig ? String(insertionConfig.capacity) : "8",
  )
  const [insIndexText, setInsIndexText] = useState(
    insertionConfig ? String(insertionConfig.insertionIndex) : "2",
  )
  const [insValueText, setInsValueText] = useState(
    insertionConfig ? String(insertionConfig.insertionValue) : "35",
  )
  const [prevInsConfig, setPrevInsConfig] = useState(insertionConfig)
  if (
    insertionConfig &&
    (insertionConfig.capacity !== prevInsConfig?.capacity ||
      insertionConfig.insertionIndex !== prevInsConfig?.insertionIndex ||
      insertionConfig.insertionValue !== prevInsConfig?.insertionValue ||
      insertionConfig.positionPreset !== prevInsConfig?.positionPreset)
  ) {
    setPrevInsConfig(insertionConfig)
    setInsCapacityText(String(insertionConfig.capacity))
    setInsIndexText(String(insertionConfig.insertionIndex))
    setInsValueText(String(insertionConfig.insertionValue))
  }
  const [delCapacityText, setDelCapacityText] = useState(
    deletionConfig ? String(deletionConfig.capacity) : "8",
  )
  const [delIndexText, setDelIndexText] = useState(
    deletionConfig ? String(deletionConfig.deletionIndex) : "2",
  )
  const [delTargetText, setDelTargetText] = useState(
    deletionConfig ? String(deletionConfig.targetValue) : "30",
  )
  const [prevDelConfig, setPrevDelConfig] = useState(deletionConfig)
  if (
    deletionConfig &&
    (deletionConfig.capacity !== prevDelConfig?.capacity ||
      deletionConfig.deletionMode !== prevDelConfig?.deletionMode ||
      deletionConfig.deletionIndex !== prevDelConfig?.deletionIndex ||
      deletionConfig.targetValue !== prevDelConfig?.targetValue ||
      deletionConfig.shrinkPolicy !== prevDelConfig?.shrinkPolicy ||
      deletionConfig.positionPreset !== prevDelConfig?.positionPreset)
  ) {
    setPrevDelConfig(deletionConfig)
    setDelCapacityText(String(deletionConfig.capacity))
    setDelIndexText(String(deletionConfig.deletionIndex))
    setDelTargetText(String(deletionConfig.targetValue))
  }
  const [preset, setPreset] = useState<InputPresetId>(
    supportedPresets[0] ?? "random",
  )
  const [arraySize, setArraySize] = useState(
    String(Math.max(2, values.length || 8)),
  )
  const [minVal, setMinVal] = useState("5")
  const [maxVal, setMaxVal] = useState("95")
  const [seedInput, setSeedInput] = useState(String(seed))
  const [validationError, setValidationError] = useState<string | null>(null)
  const [showCellsEditor, setShowCellsEditor] = useState(false)

  const parseTargetInput = (raw: string): { ok: true; value: number } | { ok: false; error: string } => {
    const trimmed = raw.trim()
    if (!trimmed) {
      return { ok: false, error: `${targetLabel} cannot be empty.` }
    }
    const num = Number(trimmed)
    if (!Number.isFinite(num) || (integerOnly && !Number.isInteger(num))) {
      return {
        ok: false,
        error: `${targetLabel} must be ${integerOnly ? "an integer" : "a finite number"}.`,
      }
    }
    if (num < minValue || num > maxValue) {
      return {
        ok: false,
        error: `${targetLabel} must be between ${minValue} and ${maxValue}.`,
      }
    }
    return { ok: true, value: num }
  }

  const handleTargetChange = (nextRaw: string) => {
    setTargetText(nextRaw)
    const parsedTarget = parseTargetInput(nextRaw)
    if (!parsedTarget.ok) {
      setValidationError(parsedTarget.error)
      return
    }
    setValidationError(null)
    onTargetDraftChange?.(parsedTarget.value)
  }

  const handleTextChange = (nextText: string) => {
    setRawText(nextText)
    const parsed = parseNumericArrayText(nextText, {
      minLength,
      maxLength,
      minValue,
      maxValue,
      integerOnly,
    })
    if (!parsed.ok) {
      setValidationError(parsed.error)
      return
    }
    if (maxRange !== undefined) {
      const rc = validateCountingRange(parsed.values, maxRange)
      if (!rc.ok) {
        setValidationError(rc.message)
        return
      }
    }
    setValidationError(null)
    onDraftChange(parsed.values, Number(seedInput) || seed)
  }

  const applyPreset = (targetPreset: InputPresetId, nextSeedValue?: number) => {
    const safeSeed = Number.isInteger(nextSeedValue)
      ? (nextSeedValue as number)
      : Number(seedInput) || 1337
    const safeLen = Math.max(
      minLength,
      Math.min(maxLength, Number(arraySize) || values.length || 8),
    )
    const minN = Math.max(-999, Math.min(998, Number(minVal) || 5))
    const maxN = Math.max(minN + 1, Math.min(999, Number(maxVal) || 95))

    const generated = generatePresetArray({
      preset: targetPreset,
      length: safeLen,
      minValue: minN,
      maxValue: maxN,
      seed: safeSeed,
    })

    setValidationError(null)
    setSeedInput(String(safeSeed))
    setRawText(generated.join(", "))
    onDraftChange(generated, safeSeed)
    onPresetGenerated?.(targetPreset, generated)
  }

  const handleRestoreDefault = () => {
    setValidationError(null)
    setRawText(defaultValues.join(", "))
    onDraftChange([...defaultValues], seed)
    if (defaultTargetValue !== undefined) {
      setTargetText(String(defaultTargetValue))
      onTargetDraftChange?.(defaultTargetValue)
    }
  }

  const handleClear = () => {
    setRawText("")
    if (minLength === 0) {
      setValidationError(null)
      onDraftChange([], Number(seedInput) || seed)
    } else {
      setValidationError(`Enter between ${minLength} and ${maxLength} numbers.`)
    }
  }

  const handleAddElement = () => {
    if (values.length >= maxLength) return
    const next = [
      ...values,
      Math.round((Number(minVal) + Number(maxVal)) / 2) || 40,
    ]
    setValidationError(null)
    setRawText(next.join(", "))
    onDraftChange(next, Number(seedInput) || seed)
  }

  const handleRemoveElement = (idx: number) => {
    if (values.length <= minLength) {
      setValidationError(`At least ${minLength} elements are required.`)
      return
    }
    const next = values.filter((_, i) => i !== idx)
    setValidationError(null)
    setRawText(next.join(", "))
    onDraftChange(next, Number(seedInput) || seed)
  }

  const handleEditCell = (idx: number, rawCell: string) => {
    const trimmed = rawCell.trim()
    if (!trimmed) return
    const n = Number(trimmed)
    if (
      !Number.isFinite(n) ||
      n < minValue ||
      n > maxValue ||
      (integerOnly && !Number.isInteger(n))
    ) {
      setValidationError(
        `Cell [${idx}] must be ${integerOnly ? "an integer" : "a finite number"} in [${minValue}, ${maxValue}].`,
      )
      return
    }
    const next = [...values]
    next[idx] = n
    if (maxRange !== undefined) {
      const rc = validateCountingRange(next, maxRange)
      if (!rc.ok) {
        setValidationError(rc.message)
        return
      }
    }
    setValidationError(null)
    setRawText(next.join(", "))
    onDraftChange(next, Number(seedInput) || seed)
  }

  const handleSubmit = () => {
    const parsed = parseNumericArrayText(rawText, {
      minLength,
      maxLength,
      minValue,
      maxValue,
      integerOnly,
    })
    if (!parsed.ok) {
      setValidationError(parsed.error)
      return
    }
    if (maxRange !== undefined) {
      const rc = validateCountingRange(parsed.values, maxRange)
      if (!rc.ok) {
        setValidationError(rc.message)
        return
      }
    }
    let resolvedTarget: number | undefined
    if (targetValue !== undefined) {
      const parsedTarget = parseTargetInput(targetText)
      if (!parsedTarget.ok) {
        setValidationError(parsedTarget.error)
        return
      }
      resolvedTarget = parsedTarget.value
    }
    if (strideValue !== undefined) {
      const sNum = Number(strideText.trim())
      if (
        !strideText.trim() ||
        !Number.isFinite(sNum) ||
        !Number.isInteger(sNum) ||
        sNum < minStride ||
        sNum > maxStride
      ) {
        setValidationError(
          `Stride must be an integer between ${minStride} and ${maxStride}.`,
        )
        return
      }
    }
    if (insertionConfig !== undefined) {
      const capNum = Number(insCapacityText.trim())
      const idxNum = Number(insIndexText.trim())
      const valNum = Number(insValueText.trim())
      if (
        !insCapacityText.trim() ||
        !Number.isFinite(capNum) ||
        !Number.isInteger(capNum) ||
        capNum < parsed.values.length ||
        capNum > insertionConfig.maxCapacity
      ) {
        setValidationError(
          `Capacity must be an integer between ${parsed.values.length} and ${insertionConfig.maxCapacity}.`,
        )
        return
      }
      if (
        !insIndexText.trim() ||
        !Number.isFinite(idxNum) ||
        !Number.isInteger(idxNum) ||
        idxNum < 0 ||
        idxNum > parsed.values.length
      ) {
        setValidationError(
          `Insertion index must be an integer between 0 and ${parsed.values.length}.`,
        )
        return
      }
      if (
        !insValueText.trim() ||
        !Number.isFinite(valNum) ||
        !Number.isInteger(valNum) ||
        valNum < minValue ||
        valNum > maxValue
      ) {
        setValidationError(
          `Insert value must be an integer between ${minValue} and ${maxValue}.`,
        )
        return
      }
    }
    if (deletionConfig !== undefined) {
      const capNum = Number(delCapacityText.trim())
      if (
        !delCapacityText.trim() ||
        !Number.isFinite(capNum) ||
        !Number.isInteger(capNum) ||
        capNum < parsed.values.length ||
        capNum > deletionConfig.maxCapacity
      ) {
        setValidationError(
          `Capacity must be an integer between ${parsed.values.length} and ${deletionConfig.maxCapacity}.`,
        )
        return
      }
      if (deletionConfig.deletionMode === "index") {
        if (parsed.values.length === 0) {
          setValidationError(
            "Indexed deletion requires a non-empty array; switch to First occurrence or All occurrences.",
          )
          return
        }
        const idxNum = Number(delIndexText.trim())
        if (
          !delIndexText.trim() ||
          !Number.isFinite(idxNum) ||
          !Number.isInteger(idxNum) ||
          idxNum < 0 ||
          idxNum >= parsed.values.length
        ) {
          setValidationError(
            `Deletion index must be an integer between 0 and ${parsed.values.length - 1}.`,
          )
          return
        }
      } else {
        const tNum = Number(delTargetText.trim())
        if (
          !delTargetText.trim() ||
          !Number.isFinite(tNum) ||
          !Number.isInteger(tNum) ||
          tNum < minValue ||
          tNum > maxValue
        ) {
          setValidationError(
            `Target value must be an integer between ${minValue} and ${maxValue}.`,
          )
          return
        }
      }
    }
    let resolvedJumpSize: number | undefined
    if (jumpStrategy === "custom") {
      const rawStep = jumpText.trim()
      const nStep = Number(rawStep)
      const check = resolveJumpSize(
        parsed.values.length,
        "custom",
        rawStep === "" ? undefined : nStep,
      )
      if (!check.ok) {
        setValidationError(check.error ?? "Invalid custom jump size.")
        return
      }
      resolvedJumpSize = check.jumpSize ?? undefined
    }
    setValidationError(null)
    onGenerateTrace(
      parsed.values,
      Number(seedInput) || seed,
      resolvedTarget,
      resolvedJumpSize,
    )
  }

  const presetOptions = INPUT_PRESET_DEFINITIONS.filter((item) =>
    supportedPresets.includes(item.id),
  )

  const selectedVariantLabel =
    variants?.find((v) => v.id === selectedVariant)?.label ?? selectedVariant
  const selectedPresetLabel =
    presetOptions.find((p) => p.id === preset)?.label ?? preset
  const selectedImplLabel =
    implementationOptions?.find((opt) => opt.value === implementation)?.label ??
    implementation
  const unsortedViolation = requireSorted
    ? findFirstUnsortedViolation(values)
    : null
  const customJumpCheck =
    jumpStrategy === "custom"
      ? resolveJumpSize(
          values.length,
          "custom",
          jumpText.trim() === "" ? undefined : Number(jumpText.trim()),
        )
      : { ok: true, jumpSize: derivedJumpSize }
  const unsupportedRecursiveCombo = Boolean(
    requireSorted &&
      implementation === "recursive" &&
      !isSupportedBinarySearchCombination(
        normalizeBinarySearchMode(selectedVariant),
        implementation,
      ),
  )
  const emptyIndexedDeletion = Boolean(
    deletionConfig &&
      deletionConfig.deletionMode === "index" &&
      values.length === 0,
  )

  const handleSortAscendingClick = () => {
    const sorted = sortValuesAscending(values)
    setValidationError(null)
    setRawText(sorted.join(", "))
    if (onSortInput) {
      onSortInput(sorted)
    } else {
      onDraftChange(sorted, Number(seedInput) || seed)
    }
  }

  const content = (
    <div
      className={embedded ? undefined : "rabit-algo-surface"}
      style={{ display: "flex", flexDirection: "column", gap: "0.8rem" }}
    >
      <div className="rabit-algo-header-bar">
        {!embedded && (
          <div>
            <span className="rabit-algo-kicker">Input configuration</span>
            <p
              style={{
                margin: "0.15rem 0 0",
                fontSize: "0.82rem",
                color: "var(--text-secondary)",
              }}
            >
              Editing input or switching variants pauses playback and generates a fresh deterministic trace.
            </p>
          </div>
        )}
        <div className="rabit-algo-row rabit-algo-input-tools">
          <Button
            size="sm"
            variant={showCellsEditor ? "outline" : "ghost"}
            onClick={() => setShowCellsEditor((v) => !v)}
          >
            {showCellsEditor ? "Hide cells" : "Edit cells"}
          </Button>
          <Button size="sm" variant="ghost" onClick={handleRestoreDefault}>
            Restore default
          </Button>
          <Button size="sm" variant="ghost" onClick={handleClear}>
            Clear
          </Button>
          {secondaryActions && secondaryActions.length > 0 && (
            <DropdownMenu
              align="end"
              header="Actions"
              actions={[...secondaryActions]}
              trigger={
                <IconButton label="Additional actions" tooltip="More actions">
                  <Icon name="more-vertical" size={16} />
                </IconButton>
              }
            />
          )}
        </div>
      </div>

      <div className="rabit-algo-input-top">
        <div className="rabit-algo-input-field rabit-algo-input-field--grow">
          <span className="rabit-algo-input-field-label" aria-hidden="true">
            Array values
          </span>
          <Input
            aria-label="Array values input"
            value={rawText}
            onChange={(e) => handleTextChange(e.target.value)}
            placeholder="5, 1, 4, 2, 8"
          />
        </div>

        {variants && variants.length > 0 && selectedVariant && onChangeVariant && (
          <div className="rabit-algo-input-field">
            <span className="rabit-algo-input-field-label" aria-hidden="true">
              {variantLabel}
            </span>
            <SelectField
              label={variantLabel}
              value={selectedVariant}
              valueLabel={selectedVariantLabel}
              onValueChange={onChangeVariant}
              options={variants.map((v) => ({
                value: v.id,
                label: v.label,
              }))}
            />
          </div>
        )}

        {implementationOptions &&
          implementation &&
          onChangeImplementation && (
            <div className="rabit-algo-input-field">
              <span className="rabit-algo-input-field-label" aria-hidden="true">
                Implementation
              </span>
              <SelectField
                label="Implementation"
                value={implementation}
                valueLabel={selectedImplLabel}
                onValueChange={(next) =>
                  onChangeImplementation(next as BinarySearchImplementation)
                }
                options={[...implementationOptions]}
              />
            </div>
          )}

        {directionOptions &&
          direction &&
          onChangeDirection && (
            <div className="rabit-algo-input-field">
              <span className="rabit-algo-input-field-label" aria-hidden="true">
                Direction
              </span>
              <SelectField
                label="Traversal direction"
                value={direction}
                valueLabel={
                  directionOptions.find((d) => d.value === direction)?.label ??
                  direction
                }
                onValueChange={onChangeDirection}
                options={[...directionOptions]}
              />
            </div>
          )}

        {strideValue !== undefined && onChangeStride && (
          <label className="rabit-algo-input-field rabit-algo-input-field--target">
            <span className="rabit-algo-input-field-label">Stride</span>
            <Input
              type="number"
              aria-label="Traversal stride"
              min={minStride}
              max={maxStride}
              step={1}
              value={strideText}
              onChange={(e) => {
                const raw = e.target.value
                setStrideText(raw)
                const trimmed = raw.trim()
                const parsed = Number(trimmed)
                if (
                  !trimmed ||
                  !Number.isFinite(parsed) ||
                  !Number.isInteger(parsed) ||
                  parsed < minStride ||
                  parsed > maxStride
                ) {
                  setValidationError(
                    `Stride must be an integer between ${minStride} and ${maxStride}.`,
                  )
                } else {
                  setValidationError(null)
                  onChangeStride(parsed)
                }
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") handleSubmit()
              }}
              placeholder="1"
            />
          </label>
        )}

        {insertionConfig && onChangeInsertionConfig && (
          <>
            <div className="rabit-algo-input-field">
              <span className="rabit-algo-input-field-label" aria-hidden="true">
                Position preset
              </span>
              <SelectField
                label="Insertion position"
                value={insertionConfig.positionPreset}
                valueLabel={
                  insertionConfig.positionPreset === "beginning"
                    ? "Beginning (0)"
                    : insertionConfig.positionPreset === "middle"
                      ? `Middle (${Math.floor(values.length / 2)})`
                      : insertionConfig.positionPreset === "end"
                        ? `End (${values.length})`
                        : "Custom index"
                }
                onValueChange={(nextPresetRaw) => {
                  const nextPreset = nextPresetRaw as
                    | "beginning"
                    | "middle"
                    | "end"
                    | "custom"
                  const nextIdx =
                    nextPreset === "beginning"
                      ? 0
                      : nextPreset === "middle"
                        ? Math.floor(values.length / 2)
                        : nextPreset === "end"
                          ? values.length
                          : insertionConfig.insertionIndex
                  setValidationError(null)
                  setInsIndexText(String(nextIdx))
                  onChangeInsertionConfig({
                    capacity: insertionConfig.capacity,
                    insertionIndex: nextIdx,
                    insertionValue: insertionConfig.insertionValue,
                    positionPreset: nextPreset,
                  })
                }}
                options={[
                  { value: "beginning", label: "Beginning (0)" },
                  {
                    value: "middle",
                    label: `Middle (${Math.floor(values.length / 2)})`,
                  },
                  { value: "end", label: `End (${values.length})` },
                  { value: "custom", label: "Custom index" },
                ]}
              />
            </div>

            <label className="rabit-algo-input-field rabit-algo-input-field--target">
              <span className="rabit-algo-input-field-label">Insert index</span>
              <Input
                type="number"
                aria-label="Insertion index"
                min={0}
                max={values.length}
                step={1}
                value={insIndexText}
                onChange={(e) => {
                  const raw = e.target.value
                  setInsIndexText(raw)
                  const parsed = Number(raw.trim())
                  if (
                    !raw.trim() ||
                    !Number.isFinite(parsed) ||
                    !Number.isInteger(parsed) ||
                    parsed < 0 ||
                    parsed > values.length
                  ) {
                    setValidationError(
                      `Insertion index must be an integer between 0 and ${values.length}.`,
                    )
                  } else {
                    setValidationError(null)
                    onChangeInsertionConfig({
                      capacity: insertionConfig.capacity,
                      insertionIndex: parsed,
                      insertionValue: insertionConfig.insertionValue,
                      positionPreset: "custom",
                    })
                  }
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") handleSubmit()
                }}
                placeholder="2"
              />
            </label>

            <label className="rabit-algo-input-field rabit-algo-input-field--target">
              <span className="rabit-algo-input-field-label">Insert value</span>
              <Input
                type="number"
                aria-label="Insert value"
                min={minValue}
                max={maxValue}
                step={1}
                value={insValueText}
                onChange={(e) => {
                  const raw = e.target.value
                  setInsValueText(raw)
                  const parsed = Number(raw.trim())
                  if (
                    !raw.trim() ||
                    !Number.isFinite(parsed) ||
                    !Number.isInteger(parsed) ||
                    parsed < minValue ||
                    parsed > maxValue
                  ) {
                    setValidationError(
                      `Insert value must be an integer between ${minValue} and ${maxValue}.`,
                    )
                  } else {
                    setValidationError(null)
                    onChangeInsertionConfig({
                      capacity: insertionConfig.capacity,
                      insertionIndex: insertionConfig.insertionIndex,
                      insertionValue: parsed,
                      positionPreset: insertionConfig.positionPreset,
                    })
                  }
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") handleSubmit()
                }}
                placeholder="35"
              />
            </label>

            <label className="rabit-algo-input-field rabit-algo-input-field--target">
              <span className="rabit-algo-input-field-label">Capacity</span>
              <Input
                type="number"
                aria-label="Array capacity"
                min={values.length}
                max={insertionConfig.maxCapacity}
                step={1}
                value={insCapacityText}
                onChange={(e) => {
                  const raw = e.target.value
                  setInsCapacityText(raw)
                  const parsed = Number(raw.trim())
                  if (
                    !raw.trim() ||
                    !Number.isFinite(parsed) ||
                    !Number.isInteger(parsed) ||
                    parsed < values.length ||
                    parsed > insertionConfig.maxCapacity
                  ) {
                    setValidationError(
                      `Capacity must be an integer between ${values.length} and ${insertionConfig.maxCapacity}.`,
                    )
                  } else {
                    setValidationError(null)
                    onChangeInsertionConfig({
                      capacity: parsed,
                      insertionIndex: insertionConfig.insertionIndex,
                      insertionValue: insertionConfig.insertionValue,
                      positionPreset: insertionConfig.positionPreset,
                    })
                  }
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") handleSubmit()
                }}
                placeholder="8"
              />
            </label>
          </>
        )}

        {deletionConfig && onChangeDeletionConfig && (
          <>
            <div className="rabit-algo-input-field">
              <span className="rabit-algo-input-field-label" aria-hidden="true">
                Deletion mode
              </span>
              <SelectField
                label="Deletion mode"
                value={deletionConfig.deletionMode}
                valueLabel={
                  deletionConfig.deletionMode === "index"
                    ? "By index (left shift)"
                    : deletionConfig.deletionMode === "first-occurrence"
                      ? "First occurrence of value"
                      : "All occurrences (compaction)"
                }
                onValueChange={(nextModeRaw) => {
                  const nextMode = nextModeRaw as
                    | "index"
                    | "first-occurrence"
                    | "all-occurrences"
                  const nextIdx =
                    values.length === 0
                      ? 0
                      : Math.max(
                          0,
                          Math.min(values.length - 1, deletionConfig.deletionIndex),
                        )
                  setValidationError(null)
                  setDelIndexText(String(nextIdx))
                  onChangeDeletionConfig({
                    capacity: deletionConfig.capacity,
                    deletionMode: nextMode,
                    deletionIndex: nextIdx,
                    targetValue: deletionConfig.targetValue,
                    shrinkPolicy: deletionConfig.shrinkPolicy,
                    positionPreset: deletionConfig.positionPreset,
                  })
                }}
                options={[
                  { value: "index", label: "By index (left shift)" },
                  { value: "first-occurrence", label: "First occurrence of value" },
                  { value: "all-occurrences", label: "All occurrences (compaction)" },
                ]}
              />
            </div>

            {deletionConfig.deletionMode === "index" && values.length > 0 && (
              <>
                <div className="rabit-algo-input-field">
                  <span
                    className="rabit-algo-input-field-label"
                    aria-hidden="true"
                  >
                    Position preset
                  </span>
                  <SelectField
                    label="Deletion position"
                    value={deletionConfig.positionPreset}
                    valueLabel={
                      deletionConfig.positionPreset === "beginning"
                        ? "Beginning (0)"
                        : deletionConfig.positionPreset === "middle"
                          ? `Middle (${Math.floor(values.length / 2)})`
                          : deletionConfig.positionPreset === "end"
                            ? `End (${values.length - 1})`
                            : "Custom index"
                    }
                    onValueChange={(nextPresetRaw) => {
                      const nextPreset = nextPresetRaw as
                        | "beginning"
                        | "middle"
                        | "end"
                        | "custom"
                      const nextIdx =
                        nextPreset === "beginning"
                          ? 0
                          : nextPreset === "middle"
                            ? Math.floor(values.length / 2)
                            : nextPreset === "end"
                              ? values.length - 1
                              : deletionConfig.deletionIndex
                      setValidationError(null)
                      setDelIndexText(String(nextIdx))
                      onChangeDeletionConfig({
                        capacity: deletionConfig.capacity,
                        deletionMode: deletionConfig.deletionMode,
                        deletionIndex: nextIdx,
                        targetValue: deletionConfig.targetValue,
                        shrinkPolicy: deletionConfig.shrinkPolicy,
                        positionPreset: nextPreset,
                      })
                    }}
                    options={[
                      { value: "beginning", label: "Beginning (0)" },
                      {
                        value: "middle",
                        label: `Middle (${Math.floor(values.length / 2)})`,
                      },
                      { value: "end", label: `End (${values.length - 1})` },
                      { value: "custom", label: "Custom index" },
                    ]}
                  />
                </div>

                <label className="rabit-algo-input-field rabit-algo-input-field--target">
                  <span className="rabit-algo-input-field-label">
                    Delete index
                  </span>
                  <Input
                    type="number"
                    aria-label="Deletion index"
                    min={0}
                    max={Math.max(0, values.length - 1)}
                    step={1}
                    value={delIndexText}
                    onChange={(e) => {
                      const raw = e.target.value
                      setDelIndexText(raw)
                      const parsed = Number(raw.trim())
                      if (
                        !raw.trim() ||
                        !Number.isFinite(parsed) ||
                        !Number.isInteger(parsed) ||
                        parsed < 0 ||
                        parsed >= values.length
                      ) {
                        setValidationError(
                          `Deletion index must be an integer between 0 and ${values.length - 1}.`,
                        )
                      } else {
                        setValidationError(null)
                        onChangeDeletionConfig({
                          capacity: deletionConfig.capacity,
                          deletionMode: deletionConfig.deletionMode,
                          deletionIndex: parsed,
                          targetValue: deletionConfig.targetValue,
                          shrinkPolicy: deletionConfig.shrinkPolicy,
                          positionPreset: "custom",
                        })
                      }
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") handleSubmit()
                    }}
                    placeholder="2"
                  />
                </label>
              </>
            )}

            {deletionConfig.deletionMode !== "index" && (
              <label className="rabit-algo-input-field rabit-algo-input-field--target">
                <span className="rabit-algo-input-field-label">Target value</span>
                <Input
                  type="number"
                  aria-label="Target value"
                  min={minValue}
                  max={maxValue}
                  step={1}
                  value={delTargetText}
                  onChange={(e) => {
                    const raw = e.target.value
                    setDelTargetText(raw)
                    const parsed = Number(raw.trim())
                    if (
                      !raw.trim() ||
                      !Number.isFinite(parsed) ||
                      !Number.isInteger(parsed) ||
                      parsed < minValue ||
                      parsed > maxValue
                    ) {
                      setValidationError(
                        `Target value must be an integer between ${minValue} and ${maxValue}.`,
                      )
                    } else {
                      setValidationError(null)
                      onChangeDeletionConfig({
                        capacity: deletionConfig.capacity,
                        deletionMode: deletionConfig.deletionMode,
                        deletionIndex: deletionConfig.deletionIndex,
                        targetValue: parsed,
                        shrinkPolicy: deletionConfig.shrinkPolicy,
                        positionPreset: deletionConfig.positionPreset,
                      })
                    }
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") handleSubmit()
                  }}
                  placeholder="30"
                />
              </label>
            )}

            {selectedVariant === "dynamic" && (
              <div className="rabit-algo-input-field">
                <span className="rabit-algo-input-field-label" aria-hidden="true">
                  Shrink policy
                </span>
                <SelectField
                  label="Shrink policy"
                  value={deletionConfig.shrinkPolicy}
                  valueLabel={
                    deletionConfig.shrinkPolicy === "quarter-full"
                      ? "Quarter-full (4n <= C)"
                      : "Shrink disabled"
                  }
                  onValueChange={(nextPolicy) => {
                    const policy =
                      nextPolicy === "quarter-full"
                        ? "quarter-full"
                        : "disabled"
                    setValidationError(null)
                    onChangeDeletionConfig({
                      capacity: deletionConfig.capacity,
                      deletionMode: deletionConfig.deletionMode,
                      deletionIndex: deletionConfig.deletionIndex,
                      targetValue: deletionConfig.targetValue,
                      shrinkPolicy: policy,
                      positionPreset: deletionConfig.positionPreset,
                    })
                  }}
                  options={[
                    { value: "disabled", label: "Shrink disabled" },
                    { value: "quarter-full", label: "Quarter-full (4n <= C)" },
                  ]}
                />
              </div>
            )}

            <label className="rabit-algo-input-field rabit-algo-input-field--target">
              <span className="rabit-algo-input-field-label">Capacity</span>
              <Input
                type="number"
                aria-label="Array capacity"
                min={values.length}
                max={deletionConfig.maxCapacity}
                step={1}
                value={delCapacityText}
                onChange={(e) => {
                  const raw = e.target.value
                  setDelCapacityText(raw)
                  const parsed = Number(raw.trim())
                  if (
                    !raw.trim() ||
                    !Number.isFinite(parsed) ||
                    !Number.isInteger(parsed) ||
                    parsed < values.length ||
                    parsed > deletionConfig.maxCapacity
                  ) {
                    setValidationError(
                      `Capacity must be an integer between ${values.length} and ${deletionConfig.maxCapacity}.`,
                    )
                  } else {
                    setValidationError(null)
                    onChangeDeletionConfig({
                      capacity: parsed,
                      deletionMode: deletionConfig.deletionMode,
                      deletionIndex: deletionConfig.deletionIndex,
                      targetValue: deletionConfig.targetValue,
                      shrinkPolicy: deletionConfig.shrinkPolicy,
                      positionPreset: deletionConfig.positionPreset,
                    })
                  }
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") handleSubmit()
                }}
                placeholder="8"
              />
            </label>
          </>
        )}

        {targetValue !== undefined && (
          <label className="rabit-algo-input-field rabit-algo-input-field--target">
            <span className="rabit-algo-input-field-label">{targetLabel}</span>
            <Input
              type="number"
              aria-label={targetLabel}
              value={targetText}
              onChange={(e) => handleTargetChange(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  handleSubmit()
                }
              }}
              placeholder="23"
            />
          </label>
        )}

        {jumpStrategy !== undefined && (
          <label className="rabit-algo-input-field rabit-algo-input-field--target">
            <span className="rabit-algo-input-field-label">
              {jumpStrategy === "automatic" ? "Jump size (√n)" : "Jump size"}
            </span>
            <Input
              type={jumpStrategy === "automatic" ? "text" : "number"}
              aria-label="Jump size"
              readOnly={jumpStrategy === "automatic"}
              value={
                jumpStrategy === "automatic"
                  ? derivedJumpSize !== null
                    ? String(derivedJumpSize)
                    : "—"
                  : jumpText
              }
              onChange={(e) => {
                const raw = e.target.value
                setJumpText(raw)
                const check = resolveJumpSize(
                  values.length,
                  "custom",
                  raw.trim() === "" ? undefined : Number(raw.trim()),
                )
                if (!check.ok) {
                  setValidationError(check.error ?? "Invalid custom jump size.")
                } else {
                  setValidationError(null)
                  if (check.jumpSize !== null) {
                    onChangeJumpSize?.(check.jumpSize)
                  }
                }
              }}
              placeholder={derivedJumpSize !== null ? String(derivedJumpSize) : "4"}
            />
          </label>
        )}

        {generating ? (
          <Button
            variant="outline"
            leading={<Icon name="stop" size={16} />}
            onClick={onCancelGeneration}
          >
            Cancel generation
          </Button>
        ) : (
          <Button
            variant="primary"
            disabled={
              Boolean(validationError) ||
              Boolean(unsortedViolation) ||
              !customJumpCheck.ok ||
              unsupportedRecursiveCombo ||
              emptyIndexedDeletion
            }
            leading={<Icon name="play" size={16} />}
            onClick={handleSubmit}
          >
            Run trace
          </Button>
        )}
      </div>

      {validationError && (
        <div
          role="alert"
          style={{
            padding: "0.5rem 0.75rem",
            borderRadius: "8px",
            border: "1px solid var(--destructive)",
            color: "var(--destructive)",
            fontSize: "0.8125rem",
          }}
        >
          {validationError}
        </div>
      )}

      {emptyIndexedDeletion && (
        <InlineMessage variant="warning" title="Indexed deletion disabled for empty array">
          <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "0.55rem" }}>
            <span>
              An empty array has no valid index in [0, n - 1]. Switch to{" "}
              <strong>First occurrence</strong> or <strong>All occurrences</strong> to trace deletion by value on [].
            </span>
            {onChangeDeletionConfig && deletionConfig && (
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  setValidationError(null)
                  onChangeDeletionConfig({
                    capacity: deletionConfig.capacity,
                    deletionMode: "first-occurrence",
                    deletionIndex: 0,
                    targetValue: deletionConfig.targetValue,
                    shrinkPolicy: deletionConfig.shrinkPolicy,
                    positionPreset: deletionConfig.positionPreset,
                  })
                }}
              >
                Switch to value deletion
              </Button>
            )}
          </div>
        </InlineMessage>
      )}

      {unsortedViolation && (
        <InlineMessage variant="warning" title="Sorted input required">
          <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "0.55rem" }}>
            <span>
              Index {unsortedViolation.previousIndex} ({unsortedViolation.previousValue}) &gt;
              Index {unsortedViolation.index} ({unsortedViolation.value}). Non-decreasing sorted
              order is required before block or interval elimination.
            </span>
            <Button size="sm" variant="outline" onClick={handleSortAscendingClick}>
              Sort input ascending
            </Button>
            {linearSearchHref && (
              <Link href={linearSearchHref} style={{ fontSize: "0.8rem", fontWeight: 600 }}>
                Use Linear Search instead
              </Link>
            )}
          </div>
        </InlineMessage>
      )}

      {unsupportedRecursiveCombo && (
        <InlineMessage variant="warning" title="Unsupported recursive boundary combination">
          <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "0.55rem" }}>
            <span>
              Recursive implementation currently supports <strong>Standard search</strong> only.
              Boundary and insertion-bound modes require Iterative execution.
            </span>
            {onChangeImplementation && (
              <Button
                size="sm"
                variant="outline"
                onClick={() => onChangeImplementation("iterative")}
              >
                Switch to Iterative
              </Button>
            )}
            {onChangeVariant && (
              <Button
                size="sm"
                variant="outline"
                onClick={() => onChangeVariant("standard")}
              >
                Switch to Standard search
              </Button>
            )}
          </div>
        </InlineMessage>
      )}

      {presetOptions.length > 0 && (
        <div className="rabit-algo-preset-grid">
          <div className="rabit-algo-input-field">
            <span className="rabit-algo-input-field-label">Preset</span>
            <SelectField
              label="Input preset"
              value={preset}
              valueLabel={selectedPresetLabel}
              onValueChange={(value) => {
                const p = value as InputPresetId
                setPreset(p)
                applyPreset(p)
              }}
              options={presetOptions.map((item) => ({
                value: item.id,
                label: item.label,
              }))}
            />
          </div>

          <label className="rabit-algo-input-field rabit-algo-input-field--num">
            <span className="rabit-algo-input-field-label">Length</span>
            <Input
              type="number"
              aria-label="Generated array size"
              min={minLength}
              max={maxLength}
              value={arraySize}
              onChange={(e) => setArraySize(e.target.value)}
              title="Array length"
            />
          </label>

          <label className="rabit-algo-input-field rabit-algo-input-field--num">
            <span className="rabit-algo-input-field-label">Min</span>
            <Input
              type="number"
              aria-label="Minimum generated value"
              value={minVal}
              onChange={(e) => setMinVal(e.target.value)}
              title="Min value"
            />
          </label>

          <label className="rabit-algo-input-field rabit-algo-input-field--num">
            <span className="rabit-algo-input-field-label">Max</span>
            <Input
              type="number"
              aria-label="Maximum generated value"
              value={maxVal}
              onChange={(e) => setMaxVal(e.target.value)}
              title="Max value"
            />
          </label>

          <label className="rabit-algo-input-field rabit-algo-input-field--num">
            <span className="rabit-algo-input-field-label">Seed</span>
            <Input
              type="number"
              aria-label="Random generator seed"
              value={seedInput}
              onChange={(e) => setSeedInput(e.target.value)}
              title="Reproducible RNG seed"
            />
          </label>

          <Button
            variant="outline"
            onClick={() =>
              applyPreset(preset, (Number(seedInput) || 1337) + 1)
            }
          >
            Generate input
          </Button>
        </div>
      )}

      {showCellsEditor && (
        <div
          className="rabit-algo-row"
          style={{
            paddingTop: "0.45rem",
            borderTop: "1px solid var(--border)",
          }}
        >
          {values.map((val, idx) => (
            <div
              key={`cell-edit-${idx}`}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "0.25rem",
              }}
            >
              <Input
                type="number"
                aria-label={`Element ${idx}`}
                style={{ width: "74px" }}
                value={String(val)}
                onChange={(e) => handleEditCell(idx, e.target.value)}
              />
              <Button
                size="sm"
                variant="ghost"
                aria-label={`Remove element ${idx}`}
                onClick={() => handleRemoveElement(idx)}
              >
                ×
              </Button>
            </div>
          ))}
          <Button size="sm" variant="outline" onClick={handleAddElement}>
            + Element
          </Button>
        </div>
      )}
    </div>
  )

  if (embedded) {
    return content
  }

  return <div className="rabit-algo-frame">{content}</div>
}
