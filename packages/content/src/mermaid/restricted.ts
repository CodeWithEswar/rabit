import type { DiagramTheme } from "./config"

export const readyMessage = "rabit-diagram-runtime"
export const renderMessage = "rabit-diagram-render"

export function requestRestrictedSvg(
  source: string,
  dark: boolean,
  signal: AbortSignal,
  palette: DiagramTheme,
) {
  return new Promise<string>((resolve, reject) => {
    signal.throwIfAborted()
    const frame = document.createElement("iframe")
    frame.src = "/content-runtime/diagram"
    frame.referrerPolicy = "no-referrer"
    frame.sandbox.add("allow-scripts")
    frame.setAttribute("aria-hidden", "true")
    frame.title = "Isolated diagram renderer"
    frame.tabIndex = -1
    frame.style.cssText =
      "position:fixed;left:-10000px;top:0;width:1200px;height:800px;border:0;pointer-events:none"
    const channel = new MessageChannel()
    let sent = false
    const cleanup = () => {
      window.clearTimeout(timer)
      window.removeEventListener("message", receive)
      signal.removeEventListener("abort", abort)
      channel.port1.close()
      channel.port2.close()
      frame.remove()
    }
    const fail = (message: string) => {
      cleanup()
      reject(new Error(message))
    }
    const abort = () => {
      cleanup()
      reject(signal.reason)
    }
    const timer = window.setTimeout(
      () => fail("Diagram rendering timed out."),
      25_000,
    )
    function receive(event: MessageEvent<unknown>) {
      if (
        sent ||
        event.source !== frame.contentWindow ||
        event.origin !== "null" ||
        event.data !== readyMessage
      )
        return
      sent = true
      frame.contentWindow?.postMessage(
        { type: renderMessage, source, dark, palette },
        "*",
        [channel.port2],
      )
    }
    channel.port1.onmessage = (event: MessageEvent<unknown>) => {
      if (typeof event.data !== "string" || event.data.length > 800_000) {
        fail("The diagram could not be rendered.")
        return
      }
      cleanup()
      resolve(event.data)
    }
    window.addEventListener("message", receive)
    signal.addEventListener("abort", abort, { once: true })
    document.body.append(frame)
  })
}
