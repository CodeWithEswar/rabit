"use client"

import {
  AVATAR_CANVAS_SIZE,
  AVATAR_GENERATOR_VERSION,
  avatarFamilies,
  avatarShapes,
  avatarSizeMap,
  generateAvatar,
  getAvatarMetadata,
  isValidAvatarSeed,
  renderAvatarSvg,
  selectAvatarPalette,
  type AvatarFamily,
  type AvatarMode,
  type AvatarShape,
  type AvatarSizeToken,
} from "@rabit/avatar"
import type { HighlightedCode } from "@rabit/content/highlight"
import { copyText, downloadFile } from "@rabit/foundation/browser"
import {
  Avatar,
  Button,
  FormField,
  InlineMessage,
  Input,
  Pagination,
  ScrollArea,
  SegmentedControl,
  SelectField,
  toast,
} from "@rabit/ui"
import { Icon } from "@rabit/ui/icons"
import { Fragment, useEffect, useMemo, useState, type CSSProperties } from "react"
import "./avatar-playground.css"

function makeDevSeed(index: number): string {
  // Deterministic 64-char hex seed derivation for development fixture previews only.
  let s1 = (0x9e3779b1 + index * 0x85ebca6b) >>> 0
  let s2 = (0xc2b2ae35 ^ (index * 0x27d4eb2f)) >>> 0
  const words: string[] = []
  for (let i = 0; i < 8; i += 1) {
    s1 = Math.imul(s1 ^ (s1 >>> 16), 0x85ebca6b) >>> 0
    s2 = Math.imul(s2 ^ (s2 >>> 13), 0xc2b2ae35) >>> 0
    const mixed = (s1 ^ s2 ^ (i * 0x243f6a88)) >>> 0
    words.push(mixed.toString(16).padStart(8, "0"))
  }
  return words.join("")
}

const DEVELOPMENT_FIXTURE_SEEDS: readonly string[] = Array.from(
  { length: 108 },
  (_, index) => makeDevSeed(index + 1),
)

const FIXTURES_PER_PAGE = 18
const SCALE_SIZES = ["xs", "sm", "md", "lg", "xl", "2xl"] as const
const PALETTE_OPTIONS = [
  { value: "dark", label: "Dark" },
  { value: "light", label: "Light" },
] as const

const familyOptions = [
  { value: "auto", label: "Auto (seed-derived)" },
  ...avatarFamilies.map((f) => ({ value: f, label: f })),
]

const shapeOptions = avatarShapes.map((s) => ({
  value: s,
  label: s.charAt(0).toUpperCase() + s.slice(1),
}))

const sizeOptions = [...SCALE_SIZES, "3xl" as const].map((value) => ({
  value,
  label: `${value} (${avatarSizeMap[value]} px)`,
}))

export function AvatarPlayground() {
  const [seedInput, setSeedInput] = useState(DEVELOPMENT_FIXTURE_SEEDS[0]!)
  const [familySelection, setFamilySelection] = useState<string>("auto")
  const [shape, setShape] = useState<AvatarShape>("rounded")
  const [size, setSize] = useState<AvatarSizeToken>("2xl")
  const [previewMode, setPreviewMode] = useState<AvatarMode>("dark")
  const [determinismMatched, setDeterminismMatched] = useState<boolean | null>(null)
  const [fixturePage, setFixturePage] = useState(1)
  const [highlightedSource, setHighlightedSource] = useState<{
    markup: string
    tokens: HighlightedCode
  }>()

  const seedValid = isValidAvatarSeed(seedInput)
  const effectiveFamily =
    familySelection === "auto" ? undefined : (familySelection as AvatarFamily)
  const fixtureStart = (fixturePage - 1) * FIXTURES_PER_PAGE
  const visibleFixtures = DEVELOPMENT_FIXTURE_SEEDS.slice(
    fixtureStart,
    fixtureStart + FIXTURES_PER_PAGE,
  )

  const metadata = useMemo(() => {
    if (!seedValid) return null
    return getAvatarMetadata(
      seedInput,
      AVATAR_GENERATOR_VERSION,
      previewMode,
      effectiveFamily,
    )
  }, [seedInput, seedValid, previewMode, effectiveFamily])

  const svgSource = useMemo(() => {
    if (!seedValid) return ""
    const palette = selectAvatarPalette(seedInput, previewMode)
    const geometry = generateAvatar({
      seed: seedInput,
      version: AVATAR_GENERATOR_VERSION,
      palette,
      family: effectiveFamily,
    })
    return renderAvatarSvg(geometry)
  }, [seedInput, seedValid, previewMode, effectiveFamily])

  const svgMarkup = svgSource
    .replaceAll("><", ">\n  <")
    .replace("\n  </svg>", "\n</svg>")
  const sourceTokens =
    highlightedSource?.markup === svgMarkup ? highlightedSource.tokens : undefined

  useEffect(() => {
    if (!svgMarkup) return
    let current = true
    void import("@rabit/content/highlight")
      .then(({ highlightCode }) => highlightCode(svgMarkup, "svg"))
      .then((tokens) => {
        if (current && tokens) setHighlightedSource({ markup: svgMarkup, tokens })
      })
      .catch(() => {
        // Keep the source readable if the syntax highlighter is unavailable.
      })
    return () => {
      current = false
    }
  }, [svgMarkup])

  function handleVerifyDeterminism() {
    if (!seedValid) return
    const palette = selectAvatarPalette(seedInput, previewMode)
    const freshSource = renderAvatarSvg(
      generateAvatar({
        seed: seedInput,
        version: AVATAR_GENERATOR_VERSION,
        palette,
        family: effectiveFamily,
      }),
    )
    setDeterminismMatched(freshSource === svgSource)
  }

  function updateSeed(seed: string) {
    setSeedInput(seed)
    setDeterminismMatched(null)
  }

  return (
    <div className="dev-avatar-workspace">
      <section className="dev-avatar-panel" aria-labelledby="dev-avatar-settings">
        <h3 id="dev-avatar-settings">Avatar settings</h3>
        <div className="dev-avatar-controls">
          <FormField
            id="dev-avatar-seed"
            label="Seed (64 hex characters)"
            error={seedValid ? undefined : "Enter 64 hexadecimal characters."}
          >
            {(props) => (
              <Input
                {...props}
                className="dev-avatar-seed"
                value={seedInput}
                maxLength={64}
                spellCheck={false}
                autoComplete="off"
                autoCapitalize="none"
                onChange={(event) => updateSeed(event.target.value.trim().toLowerCase())}
              />
            )}
          </FormField>

          <FormField id="dev-avatar-family" label="Pattern family">
            {(props) => (
              <SelectField
                id={props.id}
                label="Pattern family"
                options={familyOptions}
                value={familySelection}
                onValueChange={(next) => {
                  setFamilySelection(next)
                  setDeterminismMatched(null)
                }}
              />
            )}
          </FormField>

          <FormField id="dev-avatar-shape" label="Shape">
            {(props) => (
              <SelectField
                id={props.id}
                label="Shape"
                options={shapeOptions}
                value={shape}
                onValueChange={(next) => setShape(next as AvatarShape)}
              />
            )}
          </FormField>

          <FormField id="dev-avatar-size" label="Inspection size">
            {(props) => (
              <SelectField
                id={props.id}
                label="Inspection size"
                options={sizeOptions}
                value={size}
                onValueChange={(next) => setSize(next as AvatarSizeToken)}
              />
            )}
          </FormField>
        </div>
      </section>

      <div className="dev-avatar-stage">
        <section
          id="dev-avatar-preview"
          className="dev-avatar-panel"
          aria-labelledby="dev-avatar-preview-title"
        >
          <div className="dev-avatar-heading">
            <h3 id="dev-avatar-preview-title">Palette previews</h3>
            <span>{avatarSizeMap[size]} px</span>
          </div>

          <div className="dev-avatar-preview-grid">
            {PALETTE_OPTIONS.map(({ value, label }) => (
              <figure className="dev-avatar-swatch" data-mode={value} key={value}>
                <div className="dev-avatar-swatch-art">
                  <Avatar
                    seed={seedValid ? seedInput : undefined}
                    version={AVATAR_GENERATOR_VERSION}
                    name={label}
                    size={size}
                    shape={shape}
                    family={effectiveFamily}
                    mode={value}
                    decorative
                  />
                </div>
                <figcaption>
                  <Icon name={value === "dark" ? "moon" : "sun"} size={16} />
                  {label} monochrome
                </figcaption>
              </figure>
            ))}
          </div>

          <ul className="dev-avatar-sizes" aria-label="Avatar size scale">
            {SCALE_SIZES.map((token) => (
              <li key={token} data-selected={token === size || undefined}>
                <Avatar
                  seed={seedValid ? seedInput : undefined}
                  version={AVATAR_GENERATOR_VERSION}
                  name={token}
                  size={token}
                  shape={shape}
                  family={effectiveFamily}
                  mode={previewMode}
                  decorative
                />
                <span>{avatarSizeMap[token]} px</span>
              </li>
            ))}
          </ul>

          {metadata && (
            <dl className="dev-avatar-meta" aria-label="Avatar metadata">
              <div><dt>Version</dt><dd>v{metadata.version}</dd></div>
              <div><dt>Family</dt><dd>{metadata.family}</dd></div>
              <div><dt>Symmetry</dt><dd>{metadata.symmetry}</dd></div>
              <div><dt>Density</dt><dd>{Math.round(metadata.density * 100)}%</dd></div>
              <div><dt>Nodes</dt><dd>{metadata.shapeCount}</dd></div>
            </dl>
          )}
        </section>

        <section className="dev-avatar-panel" aria-labelledby="dev-avatar-source-title">
          <div className="dev-avatar-heading">
            <h3 id="dev-avatar-source-title">SVG source</h3>
            <span>{AVATAR_CANVAS_SIZE} × {AVATAR_CANVAS_SIZE}</span>
          </div>

          <SegmentedControl
            className="dev-avatar-palette"
            options={PALETTE_OPTIONS}
            label="SVG palette"
            value={previewMode}
            onValueChange={(mode) => {
              setPreviewMode(mode as AvatarMode)
              setDeterminismMatched(null)
            }}
          />

          <div className="dev-avatar-code">
            <div className="dev-avatar-code-bar">
              <Icon name="code" size={16} />
              <span>rabit-avatar-preview.svg</span>
            </div>
            <ScrollArea
              label="Generated SVG markup"
              className="dev-avatar-source"
              data-native-scrollbar="compact"
            >
              <pre>
                <code>
                  {sourceTokens
                    ? sourceTokens.map((line, lineIndex) => (
                        <Fragment key={lineIndex}>
                          {line.map(({ text, semantic, light, dark }, tokenIndex) => (
                            <span
                              key={tokenIndex}
                              data-syntax={semantic}
                              style={{
                                "--avatar-token-light": light,
                                "--avatar-token-dark": dark,
                                "--avatar-token-color": semantic
                                  ? `var(--syntax-${semantic})`
                                  : undefined,
                              } as CSSProperties}
                            >
                              {text}
                            </span>
                          ))}
                          {lineIndex < sourceTokens.length - 1 ? "\n" : null}
                        </Fragment>
                      ))
                    : svgMarkup || "Enter a valid seed to generate SVG markup."}
                </code>
              </pre>
            </ScrollArea>
          </div>

          <div className="dev-avatar-export">
            <Button
              size="sm"
              leading={<Icon name="copy" size={16} />}
              disabled={!seedValid}
              onClick={async () => {
                try {
                  await copyText(svgSource)
                  toast.success("SVG copied")
                } catch {
                  toast.error("Couldn’t copy SVG")
                }
              }}
            >
              Copy SVG
            </Button>
            <Button
              size="sm"
              variant="outline"
              leading={<Icon name="download" size={16} />}
              disabled={!seedValid}
              onClick={() => {
                downloadFile(svgSource, "rabit-avatar-preview.svg", "image/svg+xml")
                toast.success("SVG downloaded")
              }}
            >
              Download SVG
            </Button>
            <Button
              size="sm"
              variant="ghost"
              leading={<Icon name="refresh" size={16} />}
              disabled={!seedValid}
              onClick={handleVerifyDeterminism}
            >
              Verify determinism
            </Button>
          </div>

          {determinismMatched !== null && (
            <InlineMessage variant={determinismMatched ? "success" : "danger"} role="status">
              {determinismMatched
                ? `The SVG matched byte for byte (${svgSource.length} bytes).`
                : "The regenerated SVG differs from the current output."}
            </InlineMessage>
          )}
        </section>
      </div>

      <section className="dev-avatar-panel" aria-labelledby="dev-avatar-fixtures-heading">
        <div className="dev-avatar-heading">
          <h3 id="dev-avatar-fixtures-heading">Seed gallery</h3>
          <a href="#dev-avatar-preview">View preview <Icon name="arrow" size={16} /></a>
        </div>

        <div className="dev-avatar-gallery">
          {visibleFixtures.map((fixtureSeed, index) => {
            const meta = getAvatarMetadata(
              fixtureSeed,
              AVATAR_GENERATOR_VERSION,
              previewMode,
              effectiveFamily,
            )
            const label = `Inspect fixture ${fixtureStart + index + 1}, ${meta.family}`
            return (
              <button
                className="dev-avatar-tile"
                type="button"
                key={fixtureSeed}
                onClick={() => updateSeed(fixtureSeed)}
                aria-pressed={seedInput === fixtureSeed}
                aria-label={label}
                title={label}
              >
                <Avatar
                  seed={fixtureSeed}
                  version={AVATAR_GENERATOR_VERSION}
                  name={meta.family}
                  size="lg"
                  shape={shape}
                  family={effectiveFamily}
                  mode={previewMode}
                  decorative
                />
                <span>{meta.family}</span>
              </button>
            )
          })}
        </div>

        <div className="dev-avatar-gallery-footer">
          <span aria-live="polite">
            {fixtureStart + 1}–{fixtureStart + visibleFixtures.length} of {DEVELOPMENT_FIXTURE_SEEDS.length} fixtures
          </span>
          <Pagination
            label="Seed gallery pages"
            page={fixturePage}
            total={Math.ceil(DEVELOPMENT_FIXTURE_SEEDS.length / FIXTURES_PER_PAGE)}
            onPageChange={setFixturePage}
          />
        </div>
      </section>
    </div>
  )
}
