const rabbit = `<svg viewBox="0 0 64 64" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" d="M16 34C11 27 5 16 6 8c0-5 3-6 7-4 7 4 13 14 16 27 2-1 5-1 7 0C39 20 46 9 53 6c4-2 7 0 7 5-1 8-7 18-12 25 6 6 10 12 8 17-2 7-11 9-24 9-12 0-22-3-24-9s2-12 8-19m9 12c0 2.4-1.3 4-3.1 4s-3.1-1.6-3.1-4 1.3-4 3.1-4 3.1 1.6 3.1 4m20.2 0c0 2.4-1.3 4-3.1 4S39 48.4 39 46s1.3-4 3.1-4 3.1 1.6 3.1 4m-16.8 6.1c0-1.1 1.5-1.7 3.6-1.7s3.6.6 3.6 1.7c0 1.5-2.6 3.9-3.6 3.9s-3.6-2.4-3.6-3.9"/></svg>`

export function renderMcpLanding({
  appUrl,
  endpoint,
  ready,
}: {
  appUrl: string
  endpoint: string
  ready: boolean
}): string {
  const escape = (value: string) =>
    value.replace(
      /[&"<>]/g,
      (part) =>
        ({
          "&": "&amp;",
          '"': "&quot;",
          "<": "&lt;",
          ">": "&gt;",
        })[part]!,
    )
  const site = escape(appUrl)

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <meta name="theme-color" content="#070610">
  <meta name="description" content="Connect your AI tools to Rabit's documentation and learning tools with Model Context Protocol.">
  <title>Rabit MCP</title>
  <link rel="stylesheet" href="/landing.css">
  <link rel="icon" href="/rabit.svg" type="image/svg+xml">
  <script type="module" src="/galaxy.js"></script>
</head>
<body>
  <div class="sky" aria-hidden="true">
    <div class="sky-stars"></div>
    <div class="sky-fallback"></div>
    <canvas id="galaxy"></canvas>
    <div id="magnetic-field" class="magnetic-field"></div>
    <div class="sky-shade"></div>
  </div>
  <div class="window">
    <header class="topbar">
      <a class="brand" href="${site}" aria-label="Rabit home">${rabbit}<span>rabit<span class="brand-dot">.</span></span></a>
      <nav aria-label="Rabit">
        <a class="top-link" href="${site}/docs" aria-label="Docs" title="Documentation">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 6a7 7 0 0 0-8-1v13a7 7 0 0 1 8 1 7 7 0 0 1 8-1V5a7 7 0 0 0-8 1Zm0 0v13"/></svg>
          <span>Docs</span>
        </a>
        <a class="top-link top-console" href="${site}/settings/mcp" aria-label="MCP console" title="MCP console">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="5" width="17" height="14" rx="3"/><path d="m7.5 9 3 3-3 3m6 0h3"/></svg>
          <span>Console</span>
        </a>
      </nav>
    </header>
    <main class="hero" aria-labelledby="hero-title">
      <div class="hero-mark" aria-hidden="true">${rabbit}</div>
      <p class="eyebrow">Model Context Protocol</p>
      <h1 id="hero-title">Rabit <span>MCP</span></h1>
      <p class="intro">Bring Rabit’s documentation and learning tools into your AI workspace.</p>
      <a class="connect" href="${site}/settings/mcp/setup" aria-label="Connect a client">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6V3m6 3V3M7 6h10v4a5 5 0 0 1-10 0V6Zm5 9v3a3 3 0 0 1-3 3H6"/></svg>
        <span>Connect</span>
      </a>
      <div class="endpoint" aria-label="MCP server address">
        <span class="endpoint-label" aria-hidden="true">Endpoint</span>
        <code id="endpoint">${escape(endpoint)}</code>
        <button class="icon-button copy" id="copy-endpoint" type="button" aria-label="Copy MCP endpoint" title="Copy MCP endpoint" hidden>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="8" y="8" width="12" height="12" rx="2.5"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/></svg>
        </button>
        <span id="copy-status" class="sr-only" role="status"></span>
      </div>
    </main>
    <footer class="footer">
      <a class="health" href="/health/ready"><span class="health-dot${ready ? " is-ready" : ""}" aria-hidden="true"></span>${ready ? "MCP online" : "Service status"}</a>
      <button id="motion" class="motion" aria-label="Pause galaxy motion" title="Pause galaxy motion" type="button" hidden>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path class="pause-icon" d="M9 5v14m6-14v14"/><path class="play-icon" d="m9 5 11 7-11 7Z" stroke-linejoin="round"/></svg>
        <span>Pause</span>
      </button>
    </footer>
  </div>
</body>
</html>`
}

export const rabitFavicon = rabbit.replace(
  '<svg viewBox="0 0 64 64" fill="currentColor" aria-hidden="true">',
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" fill="#bca7ff">',
)
