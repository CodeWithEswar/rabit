"use client"

import type { TOCItemType } from "fumadocs-core/toc"
import { Icon } from "@rabit/ui/icons"
import { useEffect, useRef, useState } from "react"
import { RabitAnchorLink } from "@/components/rabit-anchor-link"
import "@/styles/page-outline.css"

export function DocsOutline({ items }: { items: readonly TOCItemType[] }) {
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
    const outline = details.current?.closest<HTMLElement>(".docs-outline, [data-page-outline]")
    const frameNode = outline?.closest<HTMLElement>(".rabit-workspace-frame")
    let frame = 0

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
      const viewportTop = scroller?.getBoundingClientRect().top ??
        header?.getBoundingClientRect().bottom ?? 60
      const boundary = viewportTop + (summary.current?.offsetHeight ?? 0) + 38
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
    const resize = new ResizeObserver(schedule)
    resize.observe(frameNode ?? document.documentElement)
    if (outline?.parentElement) resize.observe(outline.parentElement)
    frameNode?.addEventListener("scroll", schedule, { passive: true })
    window.addEventListener("scroll", schedule, { passive: true })
    window.addEventListener("hashchange", schedule)

    if (window.location.hash && isContainerScrolling(frameNode)) {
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
    }
  }, [items])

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
  function list() {
    return (
      <ul>
        {items.map((item) => (
          <li key={item.url} data-depth={item.depth}>
            <RabitAnchorLink
              href={item.url}
              aria-current={active === item.url ? "location" : undefined}
              onNavigate={() => {
                setActive(item.url)
                if (details.current?.open) {
                  details.current.open = false
                  summary.current?.focus({ preventScroll: true })
                }
              }}
            >
              {item.title}
            </RabitAnchorLink>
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
          {list()}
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
          {list()}
        </nav>
      </details>
    </>
  )
}
