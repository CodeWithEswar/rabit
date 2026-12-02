"use client"

import {
  AlertDialog,
  Button,
  Checkbox,
  Dialog,
  Input,
  SelectField,
  toast,
} from "@rabit/ui"
import { Icon } from "@rabit/ui/icons"
import { useEffect, useState } from "react"
import { fontRoles } from "@/lib/theme/contract"
import {
  fontById,
  fonts,
  fontStack,
  listUploadedFonts,
  loadThemeFont,
  pairings,
  removeUploadedFont,
  renameUploadedFont,
  supportedWeight,
  uploadedDefinition,
  uploadFont,
  type FontDefinition,
} from "@/lib/theme/fonts"
import { toggleFavorite, useThemeStudio } from "@/lib/theme/store"
import { keys, type RabitTheme } from "@/lib/theme/schema"
import { roleFields } from "./metadata"
import { PropertyRow, type ChangeProperty } from "./properties"

const defaultSample = "The quick brown fox jumps over the lazy dog."
const codeSample = "=>  ->  !=  !==  ===  <=  >=  &&  ||  ::"
const fontError = (error: unknown) =>
  error instanceof Error ? error.message : "The font could not be loaded."
type Role = keyof typeof fontRoles
const isCode = (role: Role) =>
  role === "code" ||
  role === "inline" ||
  role === "terminal" ||
  role === "metadata"

export function FontSettings({
  draft,
  onChange,
  onReplace,
  browser,
}: {
  draft: RabitTheme
  onChange: ChangeProperty
  onReplace: (theme: RabitTheme) => void
  browser: boolean
}) {
  const [role, setRole] = useState<Role>("interface")
  const [query, setQuery] = useState("")
  const [filter, setFilter] = useState("all")
  const [uploaded, setUploaded] = useState<FontDefinition[]>([])
  const [uploadOpen, setUploadOpen] = useState(false)
  const [name, setName] = useState("")
  const [sample, setSample] = useState("")
  const [preview, setPreview] = useState<{
    id: string
    font?: FontDefinition
    error?: string
  }>()
  const [pairing, setPairing] = useState("Rabit default")
  const library = useThemeStudio((state) => state.library)
  const available = [...fonts, ...uploaded]
  const current = draft.fonts?.[role]
  const id = current?.family ?? (isCode(role) ? "geist-mono" : "geist-sans")
  const definition = available.find((font) => font.id === id)
  const weight =
    current?.weight ?? (role === "heading" || role === "marketing" ? 600 : 400)
  const visualWeight = definition ? supportedWeight(definition, weight) : weight
  const requested = preview?.id ?? id
  const previewFont =
    preview && preview.font?.id === requested ? preview.font : undefined
  const roleOptions = available.filter((font) =>
    isCode(role) ? font.category === "mono" : font.category !== "mono",
  )

  function refresh() {
    void listUploadedFonts()
      .then((list) => setUploaded(list.map(uploadedDefinition)))
      .catch(() => {})
  }
  useEffect(refresh, [])
  useEffect(() => {
    let live = true
    void loadThemeFont(id, visualWeight)
      .then((font) => {
        if (live) setPreview({ id, font })
      })
      .catch((error) => {
        if (live) setPreview({ id, error: fontError(error) })
      })
    return () => {
      live = false
    }
  }, [id, visualWeight])

  const setFont = (id: string) => {
    const font = available.find((font) => font.id === id)
    if (!font) return
    onReplace({
      ...draft,
      fonts: {
        ...draft.fonts,
        [role]: {
          ...current,
          family: id,
          weight: supportedWeight(font, weight),
        },
      },
    })
  }

  const shown = available.filter((font) => {
    const matches = font.name.toLowerCase().includes(query.trim().toLowerCase())
    if (filter === "favorites")
      return matches && library.fontFavorites.includes(font.id)
    if (filter === "recent")
      return matches && library.fontRecent.includes(font.id)
    return (
      matches &&
      (filter === "all" ||
        filter === font.category ||
        (filter === "uploaded" && font.source === "uploaded"))
    )
  })

  return (
    <>
      <div className="studio-property">
        <span>Font role</span>
        <SelectField
          size="sm"
          label="Font role"
          options={keys(fontRoles).map((value) => ({
            value,
            label: fontRoles[value][0],
          }))}
          value={role}
          valueLabel={fontRoles[role][0]}
          onValueChange={(value) => setRole(value as Role)}
        />
      </div>
      <div className="studio-property">
        <span>Font family</span>
        <SelectField
          size="sm"
          label="Font family"
          value={id}
          valueLabel={definition?.name ?? "Missing font"}
          options={roleOptions.map((font) => ({
            value: font.id,
            label: font.name,
          }))}
          onValueChange={setFont}
        />
      </div>
      {definition && (
        <div className="studio-property">
          <span>Weight</span>
          {definition.variable ? (
            <label className="studio-weight">
              <input
                type="range"
                aria-label="Font weight"
                min={definition.weights[0]}
                max={definition.weights.at(-1)}
                step={1}
                value={visualWeight}
                onChange={(event) =>
                  onChange(
                    "fonts." + role + ".weight",
                    Number(event.target.value),
                  )
                }
              />
              <output>{visualWeight}</output>
            </label>
          ) : (
            <SelectField
              size="sm"
              label="Font weight"
              value={String(visualWeight)}
              valueLabel={String(visualWeight)}
              options={definition.weights.map((weight) => ({
                value: String(weight),
                label: String(weight),
              }))}
              onValueChange={(value) =>
                onChange("fonts." + role + ".weight", Number(value))
              }
            />
          )}
        </div>
      )}
      {roleFields(role)
        .filter((field) => field.kind !== "switch" || definition?.ligatures)
        .map((field) => (
          <PropertyRow
            key={field.path}
            field={field}
            draft={draft}
            resolved={draft}
            onChange={onChange}
          />
        ))}
      <div className="studio-font-specimen">
        <div className="studio-section-heading">
          <h3>Font preview</h3>
          {previewFont && <span>{previewFont.name}</span>}
        </div>
        {preview?.error && (
          <p role="status" className="studio-error">
            {preview.error} Rabit uses a fallback for this role.
          </p>
        )}
        {previewFont ? (
          <div
            style={{
              fontFamily: fontStack(previewFont),
              fontWeight: visualWeight,
              fontVariantLigatures: current?.ligatures
                ? "common-ligatures contextual"
                : "none",
              letterSpacing:
                current?.letterSpacing === undefined
                  ? undefined
                  : current.letterSpacing + "px",
            }}
          >
            <strong>Aa Bb Cc</strong>
            <p>{sample || (isCode(role) ? codeSample : defaultSample)}</p>
          </div>
        ) : (
          !preview?.error && <p role="status">Loading selected font…</p>
        )}
        {browser && (
          <Input
            aria-label="Font sample text"
            value={sample}
            onChange={(event) => setSample(event.target.value)}
            placeholder="Type a sample"
            maxLength={140}
          />
        )}
      </div>
      <div className="studio-property">
        <span>Font pairing</span>
        <div className="studio-inline-actions">
          <SelectField
            label="Font pairing"
            size="sm"
            value={pairing}
            valueLabel={pairing}
            options={pairings.map(([name]) => ({ value: name, label: name }))}
            onValueChange={setPairing}
          />
          <Button
            size="sm"
            variant="secondary"
            onClick={() => {
              const [, ui, reading, code] = pairings.find(
                ([name]) => name === pairing,
              )!
              onReplace({
                ...draft,
                fonts: {
                  ...draft.fonts,
                  interface: { ...draft.fonts?.interface, family: ui },
                  reading: { ...draft.fonts?.reading, family: reading },
                  code: { ...draft.fonts?.code, family: code },
                },
              })
            }}
          >
            Apply pairing
          </Button>
        </div>
      </div>
      {browser && (
        <section className="studio-section">
          <div className="studio-section-heading">
            <h3>Font library</h3>
            <Button
              variant="secondary"
              size="sm"
              leading={<Icon name="upload" size={16} />}
              onClick={() => setUploadOpen(true)}
            >
              Upload font
            </Button>
          </div>
          <div className="studio-inline-actions">
            <Input
              aria-label="Search fonts"
              placeholder="Find a font"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
            <SelectField
              label="Filter fonts"
              size="sm"
              value={filter}
              options={[
                { value: "all", label: "All fonts" },
                { value: "sans", label: "Sans-serif" },
                { value: "serif", label: "Serif" },
                { value: "mono", label: "Monospace" },
                { value: "favorites", label: "Favorites" },
                { value: "recent", label: "Recently used" },
                { value: "uploaded", label: "Uploads" },
              ]}
              onValueChange={setFilter}
            />
          </div>
          <ul className="studio-font-list">
            {shown.map((font) => (
              <li key={font.id}>
                <div>
                  <strong>{font.name}</strong>
                  <small>
                    {font.source === "uploaded"
                      ? "Uploaded"
                      : font.source === "local"
                        ? "Device font"
                        : font.variable
                          ? "Variable · Latin"
                          : "Static · Latin"}
                  </small>
                </div>
                <div className="studio-inline-actions">
                  <Button
                    size="xs"
                    variant="ghost"
                    onClick={() => {
                      setPreview({ id: font.id })
                      void loadThemeFont(font.id, visualWeight)
                        .then((loaded) =>
                          setPreview((current) =>
                            current?.id === font.id
                              ? { id: font.id, font: loaded }
                              : current,
                          ),
                        )
                        .catch((error) =>
                          setPreview((current) =>
                            current?.id === font.id
                              ? { id: font.id, error: fontError(error) }
                              : current,
                          ),
                        )
                    }}
                  >
                    Preview
                  </Button>
                  <Button
                    size="xs"
                    variant="ghost"
                    aria-pressed={library.fontFavorites.includes(font.id)}
                    onClick={() => toggleFavorite("fontFavorites", font.id)}
                    aria-label={"Favorite " + font.name}
                  >
                    <Icon name="bookmark" size={16} />
                  </Button>
                  {font.source === "uploaded" ? (
                    <>
                      <Dialog
                        title={"Rename " + font.name}
                        trigger={
                          <Button
                            size="xs"
                            variant="secondary"
                            onClick={() => setName(font.name)}
                          >
                            Rename
                          </Button>
                        }
                      >
                        <Input
                          aria-label="Local font name"
                          value={name}
                          onChange={(event) => setName(event.target.value)}
                        />
                        <Button
                          size="sm"
                          onClick={() =>
                            void renameUploadedFont(font.id, name)
                              .then(() => {
                                refresh()
                                toast.success("Font renamed")
                              })
                              .catch((error) => toast.error(fontError(error)))
                          }
                        >
                          Save name
                        </Button>
                      </Dialog>
                      <AlertDialog
                        title="Remove this font?"
                        description="Themes that reference this font will use a fallback."
                        confirmLabel="Remove font"
                        destructive
                        trigger={
                          <Button size="xs" variant="ghost">
                            Remove
                          </Button>
                        }
                        onConfirm={() =>
                          void removeUploadedFont(font.id)
                            .then(() => {
                              refresh()
                              if (id === font.id)
                                onChange("fonts." + role + ".family", undefined)
                              toast.success("Font removed")
                            })
                            .catch((error) => toast.error(fontError(error)))
                        }
                      />
                    </>
                  ) : (
                    font.license &&
                    fontById(font.id)?.id.startsWith("geist") === false && (
                      <a
                        href={"/licenses/fonts/" + font.id + ".txt"}
                        target="_blank"
                        rel="noreferrer"
                      >
                        {font.license}
                      </a>
                    )
                  )}
                </div>
              </li>
            ))}
            {!shown.length && <li>No matching fonts.</li>}
          </ul>
        </section>
      )}
      {uploadOpen && (
        <FontUpload
          onClose={() => setUploadOpen(false)}
          onUploaded={() => {
            refresh()
            toast.success("Font added to this device")
          }}
        />
      )}
    </>
  )
}

function FontUpload({
  onClose,
  onUploaded,
}: {
  onClose: () => void
  onUploaded: () => void
}) {
  const [file, setFile] = useState<File>()
  const [permitted, setPermitted] = useState(false)
  const [category, setCategory] = useState<FontDefinition["category"]>("sans")
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(false)
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose()
      }}
      title="Upload a local font"
      description="WOFF2, WOFF, TTF, or OTF up to 4 MB. The file stays on this device."
    >
      <div className="studio-dialog-body">
        <Input
          type="file"
          aria-label="Font file"
          accept=".woff2,.woff,.ttf,.otf"
          onChange={(event) => setFile(event.target.files?.[0])}
        />
        <SelectField
          label="Font category"
          value={category}
          options={[
            { value: "sans", label: "Sans-serif" },
            { value: "serif", label: "Serif" },
            { value: "mono", label: "Monospace" },
          ]}
          onValueChange={(value) => setCategory(value as typeof category)}
        />
        <label className="studio-checkbox">
          <Checkbox
            checked={permitted}
            onCheckedChange={(value) => setPermitted(value === true)}
          />{" "}
          I have permission to use this font.
        </label>
        {error && (
          <p className="studio-error" role="alert">
            {error}
          </p>
        )}
        <Button
          loading={loading}
          disabled={!file || !permitted}
          onClick={() => {
            if (!file) return
            setLoading(true)
            void uploadFont(file, category, permitted)
              .then(() => {
                onUploaded()
                onClose()
              })
              .catch((error) => setError(fontError(error)))
              .finally(() => setLoading(false))
          }}
        >
          Add font
        </Button>
      </div>
    </Dialog>
  )
}
