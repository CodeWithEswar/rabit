import { mkdir, readFile, writeFile } from "node:fs/promises"
import { fileURLToPath } from "node:url"
import { chromium } from "@playwright/test"
import {
  assetCategories,
  rabitAssets,
} from "../../apps/web/src/lib/assets/registry.ts"
import { assetFile } from "./files.mjs"

const output = new URL("../../artifacts/rabit-contact-sheet/", import.meta.url)
const markup = await Promise.all(
  rabitAssets.map((asset) => readFile(assetFile(asset), "utf8")),
)

function panels(asset) {
  const appearances =
    asset.theme === "light" || asset.theme === "dark"
      ? [asset.theme]
      : ["light", "dark"]
  function thumbnail(size) {
    return `<img src="${assetFile(asset).href}" width="${asset.width}" height="${asset.height}" alt=""${size ? ` style="width:${size}px;height:${size}px"` : ""}>`
  }
  const images =
    asset.id === "favicon"
      ? `<div class="favicon-scales">${[16, 32, 49].map(thumbnail).join("")}</div>`
      : thumbnail()

  return appearances
    .map(
      (appearance) => `
    <div class="tile ${appearance}">${images}
    <span>${appearance}</span></div>`,
    )
    .join("")
}

const sections = Object.entries(assetCategories)
  .map(
    ([category, title]) => `
  <section id="${category}"><header><h2>${title}</h2>
  <p>Rabit / Obsidian</p></header><div class="grid">
  ${rabitAssets
    .filter((asset) => asset.category === category)
    .map(
      (asset) => `
    <article><div class="tiles">${panels(asset)}</div>
    <footer><strong>${asset.id}.svg</strong><span>${asset.width} × ${asset.height}</span></footer></article>
  `,
    )
    .join("")}</div></section>`,
  )
  .join("")

const template = `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><title>Rabit SVG contact sheet</title><style>
  *,*::after,*::before{box-sizing:border-box}
  body{margin:0;background:#09090b;color:#fafafa;font:14px system-ui,sans-serif}
  section{padding:28px 32px 34px}
  header{display:flex;justify-content:space-between;align-items:end;border-bottom:1px solid #3f3f46;margin-bottom:16px;padding-bottom:14px}
  h2,p{margin:0} h2{font-size:25px;letter-spacing:-.03em} p,footer span{color:#a1a1aa}
  .grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}
  #landing .grid{grid-template-columns:repeat(2,minmax(0,1fr))}
  article{overflow:hidden;border:1px solid #3f3f46;border-radius:8px;background:#18181b}
  .tiles{display:flex}
  .tile{min-width:0;flex:1;display:grid;place-content:center;position:relative;height:154px;padding:7px}
  .tile img{display:block;width:142px;max-width:100%;height:134px;object-fit:contain}
  #landing .tile{height:191px} #landing .tile img{width:214px;height:166px}
  #brand .tile{height:110px} #brand .tile img{width:140px;height:76px}
  .favicon-scales{display:flex;align-items:center;gap:10px}
  .tile span{position:absolute;inset:7px auto auto 8px;font:11px ui-monospace,monospace;opacity:.72}
  .light{background:#f4f4f5;color:#27272a;color-scheme:light} .dark{background:#111113;color:#d4d4d8;color-scheme:dark}
  footer{display:flex;justify-content:space-between;gap:8px;padding:10px 12px;font:12px ui-monospace,monospace}
</style></head><body>${sections}</body></html>`

await mkdir(output, { recursive: true })
const html = new URL("index.html", output)
await writeFile(html, template, "utf8")

const browser = await chromium.launch()
try {
  const page = await browser.newPage({
    viewport: { width: 1120, height: 850 },
    deviceScaleFactor: 1,
  })
  await page.goto(html.href, { waitUntil: "load" })
  const missing = await page
    .locator("img")
    .evaluateAll((images) =>
      images
        .filter((image) => !image.complete || image.naturalWidth === 0)
        .map((image) => image.src),
    )
  if (missing.length)
    throw new Error(`SVGs failed to render: ${missing.join(", ")}`)

  const clipped = await page.evaluate(
    (svgFiles) => {
      const container = document.createElement("div")
      container.style.cssText = "position:absolute;visibility:hidden"
      document.body.append(container)
      const failures = []
      for (const { id, svg, width, height } of svgFiles) {
        container.innerHTML = svg
        const drawing = container.querySelector("svg")
        const box = drawing.getBBox()
        if (
          box.width <= 0 ||
          box.height <= 0 ||
          box.x < 1 ||
          box.y < 1 ||
          box.x + box.width > width - 1 ||
          box.y + box.height > height - 1
        ) {
          failures.push(
            `${id} [${box.x}, ${box.y}, ${box.width}, ${box.height}]`,
          )
        }
      }
      container.remove()
      return failures
    },
    rabitAssets.map(({ id, width, height }, index) => ({
      id,
      width,
      height,
      svg: markup[index],
    })),
  )
  if (clipped.length)
    throw new Error(`SVG geometry outside safe bounds: ${clipped.join(", ")}`)

  for (const category of Object.keys(assetCategories)) {
    await page
      .locator(`#${category}`)
      .screenshot({ path: fileURLToPath(new URL(`${category}.png`, output)) })
  }
  await page.screenshot({
    fullPage: true,
    path: fileURLToPath(new URL("contact-sheet.png", output)),
  })
  console.log(
    `Rendered ${rabitAssets.length} SVGs and wrote the contact sheets to ${fileURLToPath(output)}`,
  )
} finally {
  await browser.close()
}
