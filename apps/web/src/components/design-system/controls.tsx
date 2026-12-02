"use client"

import { IconButton, Sheet } from "@rabit/ui"
import { Icon } from "@rabit/ui/icons"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { useEffect, useRef, useState, type ReactNode } from "react"
import type { DesignNavigationGroup } from "@/lib/design-system/source"

export function DesignNavigation({
  groups,
}: {
  groups: DesignNavigationGroup[]
}) {
  const pathname = usePathname()
  return (
    <nav aria-label="Design system components" className="ds-navigation">
      {groups.map((group) => (
        <section
          key={group.key}
          aria-label={group.label}
          data-group={group.key}
        >
          <h2>{group.label}</h2>
          {group.pages.map(({ title, href, icon }) => (
            <Link
              key={href}
              href={href}
              prefetch={false}
              title={group.key === "playgrounds" ? title : undefined}
              aria-current={pathname === href ? "page" : undefined}
            >
              {icon && <Icon name={icon} size={16} />}
              <span>{title}</span>
            </Link>
          ))}
        </section>
      ))}
    </nav>
  )
}

export function DesignSidebar({ children }: { children: ReactNode }) {
  const current = usePathname()
  const sidebar = useRef<HTMLElement>(null)

  useEffect(() => {
    const container = sidebar.current
    const active = container?.querySelector('[aria-current="page"]')
    if (!container || !active || !container.clientHeight) return

    const visible = container.getBoundingClientRect()
    const item = active.getBoundingClientRect()
    if (item.top < visible.top || item.bottom > visible.bottom) {
      container.scrollTop +=
        (item.top + item.bottom - visible.top - visible.bottom) / 2
    }
  }, [current])

  return (
    <aside className="ds-sidebar" ref={sidebar}>
      {children}
    </aside>
  )
}

export function DesignMobileNav({ children }: { children: ReactNode }) {
  const pathname = usePathname()
  const [openAt, setOpenAt] = useState<string | null>(null)
  return (
    <div className="ds-mobile-nav">
      <Sheet
        side="left"
        title="Design system"
        open={openAt !== null && openAt === pathname}
        onOpenChange={(open) => setOpenAt(open ? pathname : null)}
        trigger={
          <IconButton label="Open component navigation">
            <Icon name="menu" size={20} />
          </IconButton>
        }
      >
        <div
          onClick={(event) => {
            if (
              event.button === 0 &&
              !event.ctrlKey &&
              !event.metaKey &&
              !event.shiftKey &&
              !event.altKey &&
              (event.target as Element).closest("a[href]")
            ) {
              setOpenAt(null)
            }
          }}
        >
          {children}
        </div>
      </Sheet>
    </div>
  )
}
