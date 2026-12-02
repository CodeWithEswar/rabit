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
  jumpStrategy,
  jumpSizeValue,
  secondaryActions,
  embedded = false,
  generating,
  onChangeVariant,
  onChangeImplementation,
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
              unsupportedRecursiveCombo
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
