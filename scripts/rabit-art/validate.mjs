import { readFile, readdir } from "node:fs/promises"
import { join, relative } from "node:path"
import { fileURLToPath } from "node:url"
import { SaxesParser } from "saxes"
import {
  assetCategories,
  rabitAssets,
  rabitSpritePath,
} from "../../apps/web/src/lib/assets/registry.ts"
import { assetFile, publicDirectory } from "./files.mjs"

const namespace = "http://www.w3.org/2000/svg"
const allowedTags = new Set([
  "svg",
  "title",
  "desc",
  "style",
  "g",
  "path",
  "circle",
  "ellipse",
  "rect",
  "line",
  "polyline",
  "polygon",
])
const allowedAttributes = new Set([
  "xmlns",
  "viewBox",
  "role",
  "aria-label",
  "aria-labelledby",
  "id",
  "d",
  "transform",
  "fill",
  "fill-rule",
  "fill-opacity",
  "stroke",
  "stroke-width",
  "stroke-linecap",
  "stroke-linejoin",
  "stroke-opacity",
  "stroke-dasharray",
  "opacity",
  "x",
  "y",
  "x1",
  "x2",
  "y1",
  "y2",
  "width",
  "height",
  "rx",
  "ry",
  "cx",
  "cy",
  "r",
  "points",
])
const unsafeValue = /url\s*\(|(?:data|javascript|file|https?):|\/\//i

function validateMarkup(asset, svg) {
  const parser = new SaxesParser({ xmlns: true })
  const fail = (message) => {
    throw new Error(message)
  }
  let depth = 0
  let element = ""
  let title = ""
  let desc = ""
  let style = ""
  let geometryCount = 0

  parser.on("error", (error) => {
    throw error
  })
  parser.on("doctype", () => fail("document type declarations are forbidden"))
  parser.on("processinginstruction", () =>
    fail("external processing instructions are forbidden"),
  )
  parser.on("opentag", (tag) => {
    depth++
    element = tag.local
    if (tag.uri !== namespace || !allowedTags.has(element))
      fail(`disallowed SVG element ${tag.name}`)
    if (["title", "desc", "style"].includes(element) && depth !== 2)
      fail(`misplaced SVG ${element}`)
    for (const attribute of Object.values(tag.attributes)) {
      if (!allowedAttributes.has(attribute.name))
        fail(`disallowed SVG attribute ${attribute.name}`)
      if (attribute.name === "xmlns") {
        if (attribute.value !== namespace) fail("unexpected SVG namespace")
      } else if (unsafeValue.test(attribute.value)) {
        fail(`unsafe reference in ${attribute.name}`)
      }
    }
    if (depth === 1) {
      if (element !== "svg") fail("root element must be svg")
      if (
        Number(tag.attributes.width?.value) !== asset.width ||
        Number(tag.attributes.height?.value) !== asset.height
      ) {
        fail("SVG intrinsic dimensions do not match the registry")
      }
      const viewBox = tag.attributes.viewBox?.value
        .trim()
        .split(/[\s,]+/)
        .map(Number)
      if (
        !viewBox ||
        viewBox.length !== 4 ||
        viewBox[0] !== 0 ||
        viewBox[1] !== 0 ||
        viewBox[2] !== asset.width ||
        viewBox[3] !== asset.height
      ) {
        fail(`expected viewBox 0 0 ${asset.width} ${asset.height}`)
      }
    } else if (element === "svg") {
      fail("nested SVG roots are forbidden")
    }
    if (
      [
        "path",
        "circle",
        "ellipse",
        "rect",
        "line",
        "polyline",
        "polygon",
      ].includes(element)
    )
      geometryCount++
  })
  parser.on("closetag", () => {
    depth--
    element = ""
  })
  function inspectText(value) {
    if (element === "title") title += value
    else if (element === "desc") desc += value
    else if (element === "style") style += value
    else if (value.trim()) fail("unexpected SVG text")
  }
  parser.on("text", inspectText)
  parser.on("cdata", inspectText)
  parser.write(svg).close()

  if (!geometryCount) fail("asset has no vector geometry")
  if (title.trim() !== asset.title || desc.trim() !== asset.alt)
    fail("missing or mismatched SVG accessibility metadata")
  if (asset.theme === "adaptive") {
    const styles =
      /^:root\s*\{(?:--[a-z-]+\s*:\s*#[0-9a-f]{3,6}\s*;?\s*)+}\s*@media\s*\(\s*prefers-color-scheme\s*:\s*dark\s*\)\s*\{\s*:root\s*\{(?:--[a-z-]+\s*:\s*#[0-9a-f]{3,6}\s*;?\s*)+}\s*}$/i
    if (!styles.test(style.trim())) fail("invalid embedded light/dark palette")
    const variableNames = (section) =>
      new Set(
        [...section.matchAll(/(--[a-z-]+)\s*:/g)].map((match) => match[1]),
      )
    const [light, dark] = style.split("@media")
    const baseVariables = variableNames(light)
    const referencedVariables = [...svg.matchAll(/var\((--[a-z-]+)\)/g)].map(
      (match) => match[1],
    )
    if (
      [...variableNames(dark), ...referencedVariables].some(
        (name) => !baseVariables.has(name),
      )
    ) {
      fail("palette references an undefined variable")
    }
  } else if (style.trim() || /var\(--/.test(svg)) {
    fail("fixed-color variants must declare their colors directly")
  }
}

const ids = new Set()
const declaredFiles = new Set()
const stats = new Map(
  Object.keys(assetCategories).map((category) => [
    category,
    { count: 0, bytes: 0 },
  ]),
)
const errors = []

for (const asset of rabitAssets) {
  try {
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(asset.id))
      throw new Error("invalid identifier")
    if (ids.has(asset.id)) throw new Error("duplicate registry identifier")
    ids.add(asset.id)
    if (asset.path !== `/assets/rabit/${asset.category}/${asset.id}.svg`)
      throw new Error("invalid asset path")
    if (declaredFiles.has(asset.path))
      throw new Error("duplicate registry file reference")
    declaredFiles.add(asset.path)
    if (
      ![asset.width, asset.height].every(
        (value) => Number.isInteger(value) && value > 0,
      )
    )
      throw new Error("invalid dimensions")
    if (!asset.title.trim() || !asset.alt.trim())
      throw new Error("missing accessible description")
    if (!["adaptive", "fixed", "light", "dark"].includes(asset.theme))
      throw new Error("unknown theme strategy")
    const svg = await readFile(assetFile(asset), "utf8")
    validateMarkup(asset, svg)
    const stat = stats.get(asset.category)
    stat.count++
    stat.bytes += Buffer.byteLength(svg)
  } catch (error) {
    errors.push(`${asset.id}: ${error.message}`)
  }
}

const assetRoot = new URL("assets/rabit/", publicDirectory)
for (const entry of await readdir(assetRoot, {
  recursive: true,
  withFileTypes: true,
})) {
  if (!entry.isDirectory() && entry.name.toLowerCase().endsWith(".svg")) {
    const file = relative(
      fileURLToPath(assetRoot),
      join(entry.parentPath, entry.name),
    ).replaceAll("\\", "/")
    const path = `/assets/rabit/${file}`
    if (!declaredFiles.has(path)) errors.push(`Unused SVG: ${path}`)
  }
}

try {
  const sprite = await readFile(
    new URL(rabitSpritePath.slice(1), publicDirectory),
    "utf8",
  )
  const pending = new Map(
    rabitAssets
      .filter((asset) => asset.theme === "adaptive")
      .map((asset) => [asset.id, `0 0 ${asset.width} ${asset.height}`]),
  )
  const parser = new SaxesParser()
  let depth = 0
  parser.on("opentag", ({ name, attributes }) => {
    depth++
    if (depth === 1 && name === "svg" && attributes.xmlns === namespace) return
    if (depth === 2 && name === "symbol") {
      const { id, viewBox } = attributes
      if (pending.get(id) === viewBox && pending.delete(id)) return
      throw new Error(`unknown symbol or incorrect viewBox: ${id}`)
    }
    if (
      depth < 3 ||
      !allowedTags.has(name) ||
      ["svg", "title", "desc", "style"].includes(name) ||
      Object.entries(attributes).some(
        ([key, value]) =>
          !allowedAttributes.has(key) || unsafeValue.test(value),
      )
    )
      throw new Error(`unexpected element or attribute: ${name}`)
  })
  parser.on("closetag", () => depth--)
  parser.write(sprite).close()
  if (pending.size)
    throw new Error(`missing symbols: ${[...pending.keys()].join(", ")}`)
} catch (error) {
  errors.push(`${rabitSpritePath}: ${error.message}`)
}

for (const pair of [
  ["logo-light", "logo-dark"],
  ["brand-lockup-light", "brand-lockup-dark"],
]) {
  const [light, dark] = pair.map((id) =>
    rabitAssets.find((asset) => asset.id === id),
  )
  if (
    light?.theme !== "light" ||
    dark?.theme !== "dark" ||
    light.width !== dark.width ||
    light.height !== dark.height
  ) {
    errors.push(`Invalid paired variants: ${pair.join(", ")}`)
  }
}

for (const [category, { count, bytes }] of stats) {
  console.log(`${assetCategories[category]}: ${count} SVGs, ${bytes} bytes`)
}
const total = [...stats.values()].reduce((sum, { bytes }) => sum + bytes, 0)
if (errors.length) {
  console.error(errors.join("\n"))
  process.exitCode = 1
} else {
  console.log(`Validated ${rabitAssets.length} SVGs, ${total} bytes total.`)
}
