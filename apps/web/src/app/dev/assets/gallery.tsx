"use client"

import { PlaygroundSelect } from "../playground-select"

import { Button, Dialog, SearchInput, toast } from "@rabit/ui"
import {
  Icon,
  iconCategories,
  iconRegistry,
  iconSizes,
  type IconCategory,
  type IconName,
  type IconSize,
} from "@rabit/ui/icons"
import { useRef, useState } from "react"

import { AssetImage } from "@/components/illustrations/illustration-frame"
import {
  assetCategories,
  type AssetCategory,
  type RegisteredAsset,
} from "@/lib/assets"

import "./gallery.css"

type GalleryAsset = RegisteredAsset & { bytes: number }
type CategoryFilter = AssetCategory | "all" | "icons"
type Selection = { asset: GalleryAsset } | { icon: IconName }

const categoryEntries = Object.entries(assetCategories) as [
  AssetCategory,
  string,
][]
const iconEntries = Object.entries(iconRegistry) as [
  IconName,
  (typeof iconRegistry)[IconName],
][]
const svgSizes = [16, 32, 64, 96, 128, 160]
const sizeOptions = (sizes: readonly number[]) =>
  sizes.map((size) => ({ value: String(size), label: `${size}px` }))
const categoryOptions = [
  { value: "all", label: "All categories" },
  ...categoryEntries.map(([value, label]) => ({ value, label })),
  { value: "icons", label: "Functional icons" },
]

const byteFormat = new Intl.NumberFormat("en", { maximumFractionDigits: 1 })
const formatBytes = (bytes: number) =>
  bytes < 1024 ? `${bytes} B` : `${byteFormat.format(bytes / 1024)} KiB`

function previewThemes(asset: GalleryAsset): readonly ("light" | "dark")[] {
  return asset.theme === "light" || asset.theme === "dark"
    ? [asset.theme]
    : ["light", "dark"]
}

function AssetPreview({ asset, size }: { asset: GalleryAsset; size: number }) {
  return (
    <span className="asset-preview" aria-hidden="true">
      {previewThemes(asset).map((appearance) => (
        <span
          className="asset-preview-tile"
          data-appearance={appearance}
          key={appearance}
        >
          <span className="asset-preview-label">{appearance}</span>
          <span className="asset-preview-art" style={{ inlineSize: size }}>
            <AssetImage name={asset.id} appearance={appearance} decorative />
          </span>
        </span>
      ))}
    </span>
  )
}

function assetUsage(asset: GalleryAsset) {
  if (asset.category !== "brand")
    return `<RabitIllustration name="${asset.id}" size="md" />`
  if (asset.id === "app-icon") return "<RabitAppIcon />"
  if (asset.id === "wordmark") return "<RabitWordmark />"
  if (asset.id.startsWith("brand-lockup") || asset.id.startsWith("logo")) {
    const component = asset.id.startsWith("logo") ? "RabitLogo" : "RabitBrand"
    const appearance =
      asset.theme === "light" || asset.theme === "dark"
        ? ` appearance="${asset.theme}"`
        : ""
    return `<${component}${appearance} />`
  }
  return `<img src="${asset.path}" width={${asset.width}} height={${asset.height}} alt="${asset.alt}" />`
}

function AssetInspector({
  selection,
  size,
  iconSize,
  onClose,
  restoreFocus,
}: {
  selection: Selection | null
  size: number
  iconSize: IconSize
  onClose: () => void
  restoreFocus: () => void
}) {
  const [copied, setCopied] = useState("")

  async function copy(value: string, label: string) {
    try {
      await navigator.clipboard.writeText(value)
      setCopied(`${label} copied`)
      toast.success(`${label} copied`)
    } catch {
      setCopied("Clipboard unavailable. Select and copy the text below.")
      toast.error("Clipboard unavailable", {
        description: "Select and copy the text manually.",
      })
    }
  }

  const asset = selection && "asset" in selection ? selection.asset : null
  const iconName = selection && "icon" in selection ? selection.icon : null
  const icon = iconName ? iconRegistry[iconName] : null
  const title = asset?.title ?? icon?.label
  const usage = asset
    ? assetUsage(asset)
    : iconName
      ? `<Icon name="${iconName}" size={${iconSize}} />`
      : ""

  return (
    <Dialog
      className="asset-inspector"
      title={title ?? "Asset inspection"}
      description={
        asset
          ? assetCategories[asset.category]
          : icon && iconCategories[icon.category]
      }
      open={Boolean(selection)}
      onOpenChange={(open) => {
        if (!open) {
          setCopied("")
          onClose()
        }
      }}
      onCloseAutoFocus={(event) => {
        event.preventDefault()
        restoreFocus()
      }}
    >
      {selection && (
        <div className="asset-inspector-body">
          {asset ? (
            <>
              <AssetPreview asset={asset} size={size} />
              <p className="asset-inspector-description">{asset.alt}</p>
              <dl className="asset-inspector-details">
                <div>
                  <dt>Dimensions</dt>
                  <dd>
                    {asset.width} × {asset.height}
                  </dd>
                </div>
                <div>
                  <dt>File size</dt>
                  <dd>{asset.bytes.toLocaleString("en")} bytes</dd>
                </div>
                <div>
                  <dt>Appearance</dt>
                  <dd>{asset.theme}</dd>
                </div>
                <div>
                  <dt>Animation</dt>
                  <dd>{asset.animation ?? "None"}</dd>
                </div>
              </dl>
              <code className="asset-code">{asset.path}</code>
            </>
          ) : (
            iconName && (
              <div className="asset-icon-inspect">
                <Icon name={iconName} size={iconSize} label={icon?.label} />
                <code>{iconSize}px · 1.75 stroke · Hugeicons</code>
              </div>
            )
          )}
          <code className="asset-code">{usage}</code>
          <div className="asset-inspector-actions">
            {asset && (
              <>
                <Button asChild size="sm">
                  <a href={asset.path} download>
                    Download SVG
                  </a>
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  leading={<Icon name="copy" size={16} />}
                  onClick={() => void copy(asset.path, "Asset path")}
                >
                  Copy path
                </Button>
              </>
            )}
            <Button
              size="sm"
              variant="outline"
              leading={<Icon name="copy" size={16} />}
              onClick={() => void copy(usage, "Component usage")}
            >
              Copy usage
            </Button>
          </div>
          <p className="sr-only" role="status">
            {copied}
          </p>
        </div>
      )}
    </Dialog>
  )
}

export default function AssetGallery({ assets }: { assets: GalleryAsset[] }) {
  const [search, setSearch] = useState("")
  const [category, setCategory] = useState<CategoryFilter>("all")
  const [size, setSize] = useState(128)
  const [iconSize, setIconSize] = useState<IconSize>(24)
  const [selection, setSelection] = useState<Selection | null>(null)
  const inspectorOpener = useRef<HTMLButtonElement | null>(null)

  const query = search.trim().toLowerCase()
  const matches = (...parts: string[]) =>
    parts.join(" ").toLowerCase().includes(query)
  const shownAssets = assets.filter(
    (asset) =>
      (category === "all" || category === asset.category) &&
      matches(
        asset.id,
        asset.title,
        asset.alt,
        asset.description,
        assetCategories[asset.category],
      ),
  )
  const shownIcons =
    category === "all" || category === "icons"
      ? iconEntries.filter(([name, icon]) =>
          matches(name, icon.label, iconCategories[icon.category]),
        )
      : []
  const totalBytes = assets.reduce((sum, asset) => sum + asset.bytes, 0)

  return (
    <div className="asset-catalog">
      <div className="asset-catalog-shell">
        <div className="asset-intro">
          <p className="asset-totals">
            {assets.length} SVGs <span>·</span> {formatBytes(totalBytes)}{" "}
            <span>·</span> {iconEntries.length} icons
          </p>
        </div>

        <div className="asset-toolbar dev-control-panel">
          <div className="asset-search">
            <SearchInput
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search assets or icons"
              aria-label="Search assets or icons"
            />
          </div>
          <PlaygroundSelect
            label="Category"
            options={categoryOptions}
            value={category}
            onValueChange={(value) => setCategory(value as CategoryFilter)}
          />
          <PlaygroundSelect
            label="SVG size"
            options={sizeOptions(svgSizes)}
            value={String(size)}
            onValueChange={(value) => setSize(Number(value))}
          />
          <PlaygroundSelect
            label="Icon size"
            options={sizeOptions(iconSizes)}
            value={String(iconSize)}
            onValueChange={(value) => setIconSize(Number(value) as IconSize)}
          />
        </div>

        <p
          className={
            query || category !== "all" ? "asset-result-count" : "sr-only"
          }
          role="status"
        >
          {shownAssets.length} SVGs · {shownIcons.length} icons
        </p>

        {categoryEntries.map(([key, label]) => {
          const categoryAssets = shownAssets.filter(
            (asset) => asset.category === key,
          )
          if (!categoryAssets.length) return null
          return (
            <section
              className="asset-section"
              key={key}
              aria-labelledby={`asset-category-${key}`}
            >
              <h2 id={`asset-category-${key}`}>{label}</h2>
              <div className="asset-grid">
                {categoryAssets.map((asset) => (
                  <button
                    className="asset-card"
                    type="button"
                    key={asset.id}
                    onClick={(event) => {
                      inspectorOpener.current = event.currentTarget
                      setSelection({ asset })
                    }}
                    aria-label={`Inspect ${asset.title} (${asset.id}.svg)`}
                  >
                    <AssetPreview asset={asset} size={size} />
                    <span className="asset-card-details">
                      <span className="asset-card-name">{asset.title}</span>
                      <span className="asset-card-meta">
                        {asset.width} × {asset.height} <span>·</span>{" "}
                        {formatBytes(asset.bytes)}
                      </span>
                    </span>
                  </button>
                ))}
              </div>
            </section>
          )
        })}

        {shownIcons.length > 0 && (
          <section
            className="asset-section"
            aria-labelledby="asset-category-icons"
          >
            <h2 id="asset-category-icons">Functional icons</h2>
            <div className="asset-icon-categories">
              {(Object.entries(iconCategories) as [IconCategory, string][]).map(
                ([key, label]) => {
                  const icons = shownIcons.filter(
                    ([, icon]) => icon.category === key,
                  )
                  if (!icons.length) return null
                  return (
                    <section
                      className="asset-icon-section"
                      data-icon-category={key}
                      key={key}
                      aria-labelledby={`icon-category-${key}`}
                    >
                      <h3 id={`icon-category-${key}`}>{label}</h3>
                      <div className="asset-icon-grid">
                        {icons.map(([name, icon]) => (
                          <button
                            className="asset-icon-card"
                            type="button"
                            key={name}
                            onClick={(event) => {
                              inspectorOpener.current = event.currentTarget
                              setSelection({ icon: name })
                            }}
                            aria-label={`Inspect ${icon.label} icon`}
                          >
                            <Icon name={name} size={iconSize} />
                            <span>{icon.label}</span>
                          </button>
                        ))}
                      </div>
                    </section>
                  )
                },
              )}
            </div>
          </section>
        )}

        {!shownAssets.length && !shownIcons.length && (
          <p className="asset-no-results">No matching assets or icons.</p>
        )}
      </div>

      <AssetInspector
        selection={selection}
        size={size}
        iconSize={iconSize}
        onClose={() => setSelection(null)}
        restoreFocus={() => inspectorOpener.current?.focus()}
      />
    </div>
  )
}
