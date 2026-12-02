import { diagramThemeKeys, mermaidOptions } from "./config"
import { readyMessage, renderMessage } from "./restricted"
import { maxRestrictedDiagramLength } from "./security"

export const diagramHostDocument =
  '<!doctype html><html lang="en"><meta charset="utf-8"><title>Isolated diagram renderer</title><script type="module" src="/content-runtime/diagram/bootstrap.mjs"></script><body></body></html>'

// This module contains only repository code and fixed configuration. Diagram source
// arrives through the message channel after the opaque frame has initialized.
export const diagramHostModule = `
const ready = ${JSON.stringify(readyMessage)};
const request = ${JSON.stringify(renderMessage)};
const maxLength = ${maxRestrictedDiagramLength};
const themes = ${JSON.stringify({ dark: mermaidOptions(true, true), light: mermaidOptions(false, true) })};
const paletteKeys = ${JSON.stringify(diagramThemeKeys)};

if (window.parent !== window && window.origin === "null") {
  const origin = new URL(window.location.href).origin;
  window.addEventListener("message", async function onMessage(event) {
    if (event.origin !== origin || event.source !== window.parent || event.data?.type !== request) return;
    const port = event.ports[0];
    const { source, dark, palette } = event.data;
    if (!port || typeof source !== "string" || source.length > maxLength) return;
    window.removeEventListener("message", onMessage);
    try {
      const { default: mermaid } = await import("./mermaid.esm.min.mjs");
      const config = dark === true ? themes.dark : themes.light;
      const colors = { ...config.themeVariables };
      for (const [key, variable] of Object.entries(paletteKeys)) {
        const color = palette?.[key];
        if (typeof color !== "string" || !/^#[0-9a-f]{6}$/i.test(color)) continue;
        colors[variable] = color;
        if (key === "node") colors.mainBkg = color;
        if (key === "line") colors.signalColor = colors.sequenceNumberColor = color;
        if (key === "foreground") colors.textColor = colors.actorTextColor = color;
      }
      mermaid.initialize({ ...config, themeVariables: colors });
      const { svg } = await mermaid.render("rabit-isolated-diagram", source);
      port.postMessage(svg);
    } catch {
      port.postMessage(null);
    } finally {
      port.close();
    }
  });
  window.parent.postMessage(ready, origin);
}
`
