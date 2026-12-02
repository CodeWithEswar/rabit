"use client"

import { Tooltip } from "@rabit/ui"
import type { TOCItemType } from "fumadocs-core/toc"
import { Icon } from "@rabit/ui/icons"
import {
  isValidElement,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react"
import { RabitAnchorLink } from "@/components/rabit-anchor-link"
import "@/styles/page-outline.css"

function extractNodeText(node: ReactNode): string {
  if (typeof node === "string" || typeof node === "number") {
    return String(node)
  }
  if (Array.isArray(node)) {
    return node.map(extractNodeText).join("")
  }
  if (isValidElement<{ children?: ReactNode }>(node)) {
    return extractNodeText(node.props.children)
  }
  return ""
}

function OutlineItemLink({
  item,
  active,
  tooltipSide,
  onNavigate,
}: {
  item: TOCItemType
  active: boolean
  tooltipSide: "left" | "top"
  onNavigate: () => void
}) {
  const textRef = useRef<HTMLSpanElement>(null)
  const [truncated, setTruncated] = useState(false)
  const fullText = extractNodeText(item.title)

  function measureOverflow() {
    const node = textRef.current
    if (!node) return
    const next = node.scrollWidth > node.clientWidth + 1
    setTruncated((prev) => (prev === next ? prev : next))
  }

  useEffect(() => {
    measureOverflow()
    const node = textRef.current
    if (!node || typeof ResizeObserver === "undefined") return
    const observer = new ResizeObserver(measureOverflow)
    observer.observe(node)
    return () => observer.disconnect()
  }, [item.title])

  return (
    <Tooltip
      content={fullText}
      side={tooltipSide}
      sideOffset={8}
      disabled={!truncated || !fullText}
    >
      <RabitAnchorLink
        href={item.url}
        aria-current={active ? "location" : undefined}
        onMouseEnter={measureOverflow}
        onFocus={measureOverflow}
        onNavigate={onNavigate}
      >
        <span ref={textRef} className="ui-truncated-text">
          {item.title}
        </span>
      </RabitAnchorLink>
    </Tooltip>
  )
}

export function DocsOutline({
  items,
  dockBelowWorkspaceHeader = false,
}: {
  items: readonly TOCItemType[]
  dockBelowWorkspaceHeader?: boolean
}) {
  const [active, setActive] = useState(items[0]?.url ?? "")
  const details = useRef<HTMLDetailsElement>(null)
  const summary = useRef<HTMLElement>(null)
  const desktopList = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const headings = items.flatMap(({ url }) => {
      const element = document.getElementById(decodeURIComponent(url.slice(1)))
      return element ? [{ element, url }] : []
    })
    const header = document.querySelector(".docs-header, .rabit-app-toolbar")
    const outline = details.current?.closest<HTMLElement>(
      ".docs-outline, [data-page-outline]",
    )
    const frameNode = outline?.closest<HTMLElement>(".rabit-workspace-frame")
    const workspaceHeader = dockBelowWorkspaceHeader
      ? frameNode?.querySelector<HTMLElement>(
          ":scope > .rabit-workspace-header",
        )
      : undefined
    const outlineInHeader = workspaceHeader?.contains(outline ?? null)
    const article = outlineInHeader
      ? frameNode?.querySelector<HTMLElement>(".docs-article")
      : outline?.parentElement
    let frame = 0
    let workspaceOffset = 0

    function measureWorkspaceHeader() {
      if (!workspaceHeader || !article) return
      const inset =
        parseFloat(getComputedStyle(workspaceHeader).insetBlockStart) || 0
      const headerBounds = workspaceHeader.getBoundingClientRect()
      const headerHeight =
        outlineInHeader && summary.current
          ? summary.current.getBoundingClientRect().bottom - headerBounds.top
          : headerBounds.height
      workspaceOffset = inset + headerHeight
      article.style.setProperty(
        "--docs-workspace-offset",
        `${workspaceOffset}px`,
      )
    }

    function isContainerScrolling(el: HTMLElement | null | undefined) {
      if (!el) return false
      const overflowY = getComputedStyle(el).overflowY
      return (
        (overflowY === "auto" || overflowY === "scroll") &&
        el.scrollHeight > el.clientHeight + 1
      )
    }

    function update() {
      frame = 0
      const first = headings[0]
      if (!first) return
      const scroller = isContainerScrolling(frameNode) ? frameNode : null
      const scrollportTop = scroller?.getBoundingClientRect().top
      const viewportTop = workspaceHeader
        ? (scrollportTop ?? 0) + workspaceOffset
        : (scrollportTop ?? header?.getBoundingClientRect().bottom ?? 60)
      const summaryHeight = outlineInHeader
        ? 0
        : (summary.current?.offsetHeight ?? 0)
      const boundary = viewportTop + summaryHeight + 38
      const last = headings.at(-1)
      const scrollTop = scroller ? scroller.scrollTop : window.scrollY
      const range = scroller
        ? scroller.scrollHeight - scroller.clientHeight
        : document.documentElement.scrollHeight - window.innerHeight
      const read = range > 0 ? Math.max(0, Math.min(1, scrollTop / range)) : 0
      outline?.style.setProperty("--docs-progress", String(read))
      const reachedEnd = scrollTop > 0 && scrollTop >= range - 4
      if (reachedEnd && last) {
        setActive(last.url)
        return
      }
      let selected = first.url
      for (const { element, url } of headings) {
        if (element.getBoundingClientRect().top > boundary) break
        selected = url
      }
      setActive(selected)
    }
    function schedule() {
      if (!frame) frame = window.requestAnimationFrame(update)
    }
    const observer = new IntersectionObserver(schedule)
    headings.forEach(({ element }) => observer.observe(element))
    const resize = new ResizeObserver(() => {
      measureWorkspaceHeader()
      schedule()
    })
    resize.observe(frameNode ?? document.documentElement)
    if (article) resize.observe(article)
    if (workspaceHeader) resize.observe(workspaceHeader)
    frameNode?.addEventListener("scroll", schedule, { passive: true })
    window.addEventListener("scroll", schedule, { passive: true })
    window.addEventListener("hashchange", schedule)

    measureWorkspaceHeader()
    if (
      window.location.hash &&
      (workspaceHeader || isContainerScrolling(frameNode))
    ) {
      const target = document.getElementById(
        decodeURIComponent(window.location.hash.slice(1)),
      )
      target?.scrollIntoView({ block: "start" })
    }

    schedule()
    return () => {
      observer.disconnect()
      resize.disconnect()
      frameNode?.removeEventListener("scroll", schedule)
      window.removeEventListener("scroll", schedule)
      window.removeEventListener("hashchange", schedule)
      window.cancelAnimationFrame(frame)
      if (workspaceHeader)
        article?.style.removeProperty("--docs-workspace-offset")
    }
  }, [items, dockBelowWorkspaceHeader])

  useEffect(() => {
    const list = desktopList.current
    const link = list?.querySelector('[aria-current="location"]')
    if (
      !list ||
      !link ||
      list.clientHeight === 0 ||
      list.scrollHeight <= list.clientHeight
    )
      return
    const viewport = list.getBoundingClientRect()
    const row = link.getBoundingClientRect()
    if (row.top < viewport.top) list.scrollTop += row.top - viewport.top
    else if (row.bottom > viewport.bottom)
      list.scrollTop += row.bottom - viewport.bottom
  }, [active])

  if (!items.length) return null
  function list(tooltipSide: "left" | "top") {
    return (
      <ul>
        {items.map((item) => (
          <li key={item.url} data-depth={item.depth}>
            <OutlineItemLink
              item={item}
              active={active === item.url}
              tooltipSide={tooltipSide}
              onNavigate={() => {
                setActive(item.url)
                if (details.current?.open) {
                  details.current.open = false
                  summary.current?.focus({ preventScroll: true })
                }
              }}
            />
          </li>
        ))}
      </ul>
    )
  }
  return (
    <>
      <nav className="docs-outline-desktop" aria-label="On this page">
        <div className="docs-outline-heading">
          <Icon name="menu" size={16} />
          <h2>On this page</h2>
        </div>
        <div className="docs-outline-progress" aria-hidden="true">
          <span />
        </div>
        <div
          className="docs-outline-list"
          ref={desktopList}
          data-native-scrollbar="compact"
        >
          {list("left")}
        </div>
      </nav>
      <details className="docs-outline-compact" ref={details}>
        <summary ref={summary}>
          <Icon name="menu" size={16} />
          <span>On this page</span>
          <Icon name="chevron" size={16} />
          <span className="docs-outline-progress" aria-hidden="true">
            <span />
          </span>
        </summary>
        <nav aria-label="Page outline" data-native-scrollbar="compact">
          {list("top")}
        </nav>
      </details>
    </>
  )
}
