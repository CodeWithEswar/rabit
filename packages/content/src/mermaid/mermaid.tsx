"use client"

import {
  BevelFrame,
  Button,
  CodeHeader,
  CopyButton,
  copyToClipboard,
  DropdownMenu,
  ExpandButton,
  FullscreenContainer,
  IconButton,
  ToggleButton,
  toast,
  type MenuAction,
} from "@rabit/ui"
import { Icon } from "@rabit/ui/icons"
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type PointerEvent,
  type ReactNode,
  type Ref,
} from "react"
import { CodeBlock } from "../code/code-block"
import { downloadContent } from "../download"
import { setContentPreferences, useContentPreferences } from "../preferences"
import { diagramThemeKeys, type DiagramTheme } from "./config"
import { diagramType, validateDiagram } from "./security"

type Asset = { svg: string; url: string; width: number; height: number }

function subscribeTheme(listener: () => void, scope: HTMLElement | null) {
  const observer = new MutationObserver(listener)
  observer.observe(
    scope?.closest("[data-theme-scope]") ?? document.documentElement,
    {
      attributes: true,
      attributeFilter: ["data-theme", "data-studio-revision"],
    },
  )
  return () => observer.disconnect()
}
const defaultTheme = '{"dark":true,"palette":{}}'
function appliedTheme(target: HTMLElement | null) {
  if (!target) return defaultTheme
  const scope =
    target.closest<HTMLElement>("[data-theme-scope]") ??
    document.documentElement
  const styles = getComputedStyle(scope)
  const palette = Object.fromEntries(
    Object.keys(diagramThemeKeys).flatMap((key) => {
      const color = styles
        .getPropertyValue(
          "--diagram-" +
            key.replace(/[A-Z]/g, (letter) => "-" + letter.toLowerCase()),
        )
        .trim()
      return /^#[a-f\d]{6}(?:[a-f\d]{2})?$/i.test(color)
        ? [[key, color.slice(0, 7)]]
        : []
    }),
  )
  return JSON.stringify({ dark: scope.dataset.theme !== "light", palette })
}
const zoomLimit = (value: number) => Math.min(4, Math.max(0.25, value))

function DiagramView({
  asset,
  description,
  title,
  desktopActions,
  menuActions = [],
  menuRef,
  beforeCanvas,
}: {
  asset?: Asset
  description: string
  title: string
  desktopActions?: ReactNode
  menuActions?: readonly MenuAction[]
  menuRef?: Ref<HTMLButtonElement>
  beforeCanvas?: ReactNode
}) {
  const [scale, setScale] = useState(1)
  const [pan, setPan] = useState({ x: 0, y: 0 })
  const [dragMode, setDragMode] = useState(false)
  const pointers = useRef(new Map<number, { x: number; y: number }>())
  const { grid } = useContentPreferences()
  const [localGrid, setLocalGrid] = useState<boolean>()
  const showGrid = localGrid ?? grid

  function reset() {
    setScale(1)
    setPan({ x: 0, y: 0 })
  }
  function zoomOut() {
    setScale((current) => zoomLimit(current / 1.25))
  }
  function zoomIn() {
    setScale((current) => zoomLimit(current * 1.25))
  }
  function togglePan() {
    pointers.current.clear()
    setDragMode(!dragMode)
  }
  function toggleGrid() {
    setLocalGrid(!showGrid)
    setContentPreferences({ grid: !showGrid })
  }
  function pointerDown(event: PointerEvent<HTMLDivElement>) {
    if (!dragMode || (event.pointerType === "mouse" && event.button !== 0))
      return
    event.currentTarget.setPointerCapture(event.pointerId)
    pointers.current.set(event.pointerId, {
      x: event.clientX,
      y: event.clientY,
    })
  }
  function pointerMove(event: PointerEvent<HTMLDivElement>) {
    const previous = pointers.current.get(event.pointerId)
    if (!previous) return
    const current = { x: event.clientX, y: event.clientY }
    const other = Array.from(pointers.current.entries()).find(
      ([id]) => id !== event.pointerId,
    )?.[1]
    pointers.current.set(event.pointerId, current)
    if (other) {
      const distance = Math.hypot(previous.x - other.x, previous.y - other.y)
      if (distance > 4)
        setScale((old) =>
          zoomLimit(
            (old * Math.hypot(current.x - other.x, current.y - other.y)) /
              distance,
          ),
        )
    } else {
      setPan(({ x, y }) => ({
        x: x + current.x - previous.x,
        y: y + current.y - previous.y,
      }))
    }
  }
  function pointerEnd(event: PointerEvent<HTMLDivElement>) {
    pointers.current.delete(event.pointerId)
  }

  const viewActions: MenuAction[] = asset
    ? [
        {
          id: "zoom-out",
          label: "Zoom out",
          disabled: scale <= 0.25,
          onSelect: zoomOut,
        },
        {
          id: "zoom-in",
          label: "Zoom in",
          disabled: scale >= 4,
          onSelect: zoomIn,
        },
        { id: "reset", label: "Reset view", onSelect: reset },
        {
          id: "pan",
          label: dragMode ? "Disable pan" : "Enable pan",
          onSelect: togglePan,
        },
        {
          id: "grid",
          label: showGrid ? "Hide grid" : "Show grid",
          onSelect: toggleGrid,
        },
      ]
    : []
  const percentage = `${Math.round(scale * 100)}%`

  return (
    <>
      <CodeHeader
        className={
          desktopActions
            ? "rc-diagram-header"
            : "rc-diagram-header rc-diagram-dialog-header"
        }
        label={
          desktopActions ? (
            <span className="ui-file-label">
              <Icon name="code" size={16} />
              <span className="rc-diagram-title" title={title}>
                {title}
              </span>
            </span>
          ) : (
            <span aria-live="polite">{percentage}</span>
          )
        }
      >
        {desktopActions && (
          <div className="rc-diagram-desktop-actions">{desktopActions}</div>
        )}
        <div className="rc-diagram-mobile-actions">
          {desktopActions && asset && (
            <span aria-live="polite">{percentage}</span>
          )}
          <DropdownMenu
            align="end"
            modal={false}
            trigger={
              <IconButton
                ref={menuRef}
                label="Diagram actions"
                variant="secondary"
              >
                <Icon name="more" size={16} />
              </IconButton>
            }
            actions={[...menuActions, ...viewActions]}
          />
        </div>
      </CodeHeader>
      {beforeCanvas}
      {asset && (
        <>
          <div
            className="rc-diagram-canvas"
            data-grid={showGrid || undefined}
            data-drag={dragMode || undefined}
            role="region"
            aria-label="Diagram canvas"
            tabIndex={0}
            onPointerDown={pointerDown}
            onPointerMove={pointerMove}
            onPointerUp={pointerEnd}
            onPointerCancel={pointerEnd}
            onLostPointerCapture={pointerEnd}
            onKeyDown={(event) => {
              const steps = {
                ArrowLeft: [-28, 0],
                ArrowRight: [28, 0],
                ArrowUp: [0, -28],
                ArrowDown: [0, 28],
              } as const
              const step = steps[event.key as keyof typeof steps]
              if (!step) return
              event.preventDefault()
              setPan(({ x, y }) => ({ x: x + step[0], y: y + step[1] }))
            }}
          >
            <img
              src={asset.url}
              alt={description}
              draggable={false}
              width={asset.width}
              height={asset.height}
              style={{
                transform:
                  "translate(" +
                  pan.x +
                  "px, " +
                  pan.y +
                  "px) scale(" +
                  scale +
                  ")",
              }}
            />
          </div>
          <div className="rc-diagram-footer">
            <span aria-live="polite">{percentage}</span>
            <Button
              size="xs"
              variant="ghost"
              aria-label="Zoom out"
              disabled={scale <= 0.25}
              onClick={zoomOut}
            >
              −
            </Button>
            <Button
              size="xs"
              variant="ghost"
              aria-label="Zoom in"
              disabled={scale >= 4}
              onClick={zoomIn}
            >
              +
            </Button>
            <Button size="xs" variant="ghost" onClick={reset}>
              Fit
            </Button>
            <Button size="xs" variant="ghost" onClick={reset}>
              Reset view
            </Button>
            <ToggleButton
              size="xs"
              variant="ghost"
              pressed={dragMode}
              onClick={togglePan}
            >
              Pan
            </ToggleButton>
            <ToggleButton
              size="xs"
              variant="ghost"
              pressed={showGrid}
              onClick={toggleGrid}
            >
              Grid
            </ToggleButton>
          </div>
        </>
      )}
    </>
  )
}

async function downloadPng(asset: Asset) {
  const image = new Image()
  image.src = asset.url
  await image.decode()
  const scale = Math.min(2, 4096 / Math.max(asset.width, asset.height))
  const canvas = document.createElement("canvas")
  canvas.width = Math.max(1, Math.round(asset.width * scale))
  canvas.height = Math.max(1, Math.round(asset.height * scale))
  const art = canvas.getContext("2d")
  if (!art) throw new Error("Image export unavailable.")
  art.drawImage(image, 0, 0, canvas.width, canvas.height)
  const result = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve),
  )
  if (!result) throw new Error("Image export unavailable.")
  downloadContent(result, "diagram.png", "image/png")
}

export function Mermaid({
  source,
  title = "Mermaid diagram",
  description,
  restricted = false,
}: {
  source: string
  title?: string
  description?: string
  restricted?: boolean
}) {
  const frame = useRef<HTMLElement>(null)
  const subscribe = useCallback(
    (listener: () => void) => subscribeTheme(listener, frame.current),
    [],
  )
  const snapshot = useCallback(() => appliedTheme(frame.current), [])
  const appearance = useSyncExternalStore(
    subscribe,
    snapshot,
    () => defaultTheme,
  )
  const [showSource, setShowSource] = useState(false)
  const [fullscreenOpen, setFullscreenOpen] = useState(false)
  const [retries, setRetries] = useState(0)
  const [visible, setVisible] = useState(false)
  const expandTrigger = useRef<HTMLButtonElement>(null)
  const menuTrigger = useRef<HTMLButtonElement>(null)
  const [rendered, setRendered] = useState<{
    source: string
    theme: string
    asset?: Asset
    failed?: boolean
  }>()
  const correct =
    rendered?.source === source && rendered.theme === appearance
      ? rendered
      : undefined
  const asset = rendered?.source === source ? rendered.asset : undefined
  const validation = validateDiagram(source, restricted)
  const error =
    validation ||
    (correct?.failed
      ? "Check connector syntax and matching delimiters in the diagram source."
      : undefined)

  useEffect(() => {
    const target = frame.current
    if (!target) return
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setVisible(true)
          observer.disconnect()
        }
      },
      { rootMargin: "240px" },
    )
    observer.observe(target)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    if (!visible || validation) return
    const controller = new AbortController()
    const { dark, palette } = JSON.parse(appearance) as {
      dark: boolean
      palette: DiagramTheme
    }
    const timer = window.setTimeout(
      () => {
        void import("./render")
          .then(({ renderDiagram }) =>
            renderDiagram(source, dark, restricted, controller.signal, palette),
          )
          .then((diagram) => {
            if (controller.signal.aborted) return
            const url = URL.createObjectURL(
              new Blob([diagram.svg], { type: "image/svg+xml;charset=utf-8" }),
            )
            setRendered({
              source,
              theme: appearance,
              asset: { ...diagram, url },
            })
          })
          .catch(() => {
            if (!controller.signal.aborted)
              setRendered({ source, theme: appearance, failed: true })
          })
      },
      Object.keys(palette).length ? 180 : 0,
    )
    return () => {
      controller.abort()
      window.clearTimeout(timer)
    }
  }, [source, appearance, retries, restricted, validation, visible])

  useEffect(() => {
    if (!asset?.url) return
    return () => URL.revokeObjectURL(asset.url)
  }, [asset?.url])

  const sourceLabel = showSource ? "Hide source" : "View source"
  const toggleSource = () => setShowSource((shown) => !shown)
  const exportActions: MenuAction[] = asset
    ? [
        {
          id: "svg",
          label: "Download SVG",
          onSelect: () =>
            downloadContent(asset.svg, "diagram.svg", "image/svg+xml"),
        },
        {
          id: "png",
          label: "Download PNG",
          onSelect: () => {
            void downloadPng(asset).catch(() =>
              toast.error("PNG export unavailable"),
            )
          },
        },
      ]
    : []
  const menuActions: MenuAction[] = [
    { id: "source", label: sourceLabel, onSelect: toggleSource },
    {
      id: "copy",
      label: "Copy diagram source",
      onSelect: () => {
        void copyToClipboard(source)
      },
    },
    ...exportActions,
  ]
  if (asset)
    menuActions.push({
      id: "fullscreen",
      label: "Fullscreen diagram",
      onSelect: () => setFullscreenOpen(true),
    })

  return (
    <BevelFrame
      as="figure"
      className="rc-diagram"
      ref={frame}
      aria-label={title}
    >
      <DiagramView
        title={title}
        description={description ?? title}
        asset={asset}
        menuRef={menuTrigger}
        menuActions={menuActions}
        desktopActions={
          <>
            <Button
              size="xs"
              variant="ghost"
              aria-expanded={showSource}
              onClick={toggleSource}
            >
              {sourceLabel}
            </Button>
            <CopyButton value={source} label="Copy diagram source" />
            {asset && (
              <>
                <DropdownMenu
                  trigger={
                    <Button
                      size="xs"
                      variant="ghost"
                      aria-label="Export diagram"
                    >
                      <Icon name="download" size={16} />
                    </Button>
                  }
                  actions={exportActions}
                />
                <FullscreenContainer
                  title={title}
                  open={fullscreenOpen}
                  onOpenChange={setFullscreenOpen}
                  trigger={
                    <ExpandButton
                      ref={expandTrigger}
                      label="Fullscreen diagram"
                    />
                  }
                  onCloseAutoFocus={(event) => {
                    const trigger = expandTrigger.current?.getClientRects()
                      .length
                      ? expandTrigger.current
                      : menuTrigger.current
                    if (!trigger) return
                    event.preventDefault()
                    trigger.focus({ preventScroll: true })
                  }}
                >
                  <DiagramView
                    title={title}
                    asset={asset}
                    description={description ?? title}
                  />
                </FullscreenContainer>
              </>
            )}
          </>
        }
        beforeCanvas={
          <>
            <div className="rc-diagram-meta">
              Mermaid{diagramType(source) ? " · " + diagramType(source) : ""}
              {description ? " · " + description : ""}
            </div>
            {!asset && (
              <div className="rc-diagram-placeholder" role="status">
                {error ? (
                  <>
                    <img
                      width={88}
                      height={88}
                      src="/assets/rabit/states/failed.svg"
                      alt=""
                    />
                    <strong>Diagram unavailable</strong>
                    <p>{error}</p>
                    {!validation && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setRetries(retries + 1)}
                      >
                        Retry diagram
                      </Button>
                    )}
                  </>
                ) : (
                  <span>
                    {visible ? "Rendering diagram…" : "Diagram preview"}
                  </span>
                )}
              </div>
            )}
          </>
        }
      />
      {showSource && <CodeBlock code={source} filename="diagram.mmd" />}
    </BevelFrame>
  )
}
