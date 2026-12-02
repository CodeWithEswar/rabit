"use client"

import { Button, IconButton, Sheet } from "@rabit/ui"
import { Icon } from "@rabit/ui/icons"
import { AnimatePresence, LayoutGroup, LazyMotion, domMax } from "motion/react"
import * as m from "motion/react-m"
import Link from "next/link"
import { useEffect, useState } from "react"
import { AppearanceSwitch } from "@/components/appearance-switch"
import { AccountNavAction } from "@/features/identity/components/account-nav-action"
import {
  NavigationSearch,
  type NavigationSearchGroup,
} from "@/components/navigation-search"
import { RabitAnchorLink } from "@/components/rabit-anchor-link"
import { useCloseOnMediaMatch } from "@/hooks/use-close-on-media-match"
import { rabitMotion } from "@/lib/landing/motion"
import { useRabitReducedMotion } from "@/lib/landing/reduced-motion"

const sections = [
  { hash: "#learn", label: "Learn" },
  { hash: "#practice", label: "Practice" },
  { hash: "#community", label: "Community" },
] as const

export function LandingNavigation({
  repository,
  start,
  pages,
}: {
  repository?: string
  start: string
  pages: NavigationSearchGroup["pages"]
}) {
  const [active, setActive] = useState("")
  const [open, setOpen] = useState(false)
  const reduced = useRabitReducedMotion()
  useCloseOnMediaMatch("(min-width: 850.02px)", open, () => setOpen(false))
  useEffect(() => {
    const targets = sections.flatMap(({ hash }) => {
      const element = document.getElementById(hash.slice(1))
      return element ? [{ hash, element }] : []
    })
    let frame = 0
    let current = ""
    function update() {
      frame = 0
      const boundary = Math.max(84, window.innerHeight * 0.24)
      let next = ""
      for (const { hash, element } of targets) {
        if (element.getBoundingClientRect().top > boundary) break
        next = hash
      }
      if (current === next) return
      current = next
      setActive(next)
    }
    function schedule() {
      if (!frame) frame = window.requestAnimationFrame(update)
    }
    window.addEventListener("scroll", schedule, { passive: true })
    window.addEventListener("resize", schedule)
    schedule()
    return () => {
      window.cancelAnimationFrame(frame)
      window.removeEventListener("scroll", schedule)
      window.removeEventListener("resize", schedule)
    }
  }, [])

  return (
    <LazyMotion features={domMax}>
      <nav aria-label="Rabit platform" className="home-primary-nav">
        <Link
          href="/docs"
          className="home-doc-link"
          aria-label="Explore documentation"
        >
          Docs
        </Link>
        <LayoutGroup id="home-nav">
          {sections.map(({ hash, label }) => (
            <RabitAnchorLink
              key={hash}
              href={hash}
              className="home-nav-section"
              aria-current={active === hash ? "location" : undefined}
            >
              {label}
              {active === hash && (
                <m.span
                  className="home-nav-current"
                  layoutId={reduced ? undefined : "current"}
                  transition={
                    reduced ? { duration: 0 } : rabitMotion.spring.responsive
                  }
                  aria-hidden="true"
                />
              )}
            </RabitAnchorLink>
          ))}
        </LayoutGroup>
      </nav>
      <div className="home-nav-actions">
        <NavigationSearch
          documentation
          groups={[{ label: "Documentation", pages }]}
        />
        {repository && (
          <a
            className="ui-button ui-secondary home-repo-link"
            aria-label="Rabit on GitHub"
            href={repository}
          >
            <Icon name="github" size={16} />
          </a>
        )}
        <AppearanceSwitch />
        <AccountNavAction className="home-account-action" />
        <Button asChild className="home-start">
          <Link href={start}>
            Get started <Icon name="arrow" size={16} />
          </Link>
        </Button>
        <div className="home-mobile-menu">
          <Sheet
            open={open}
            onOpenChange={setOpen}
            title="Rabit navigation"
            description="Jump to a section or open the documentation."
            className="rabit-navigation-sheet"
            side="right"
            trigger={
              <IconButton label="Open navigation" variant="secondary">
                <Icon name="menu" size={20} />
              </IconButton>
            }
          >
            <AnimatePresence initial={false}>
              {open && (
                <m.nav
                  className="home-mobile-links"
                  aria-label="Mobile platform"
                  initial={reduced ? false : { opacity: 0.65, x: 8 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0 }}
                >
                  <Button asChild variant="ghost">
                    <Link href="/docs" onClick={() => setOpen(false)}>
                      Documentation
                    </Link>
                  </Button>
                  {sections.map(({ hash, label }) => (
                    <Button asChild variant="ghost" key={hash}>
                      <RabitAnchorLink
                        href={hash}
                        onClick={() => setOpen(false)}
                      >
                        {label}
                      </RabitAnchorLink>
                    </Button>
                  ))}
                  <Button asChild variant="outline">
                    <Link href={start} onClick={() => setOpen(false)}>
                      Get started
                    </Link>
                  </Button>
                  <AccountNavAction onNavigate={() => setOpen(false)} />
                  {repository && (
                    <Button asChild variant="ghost">
                      <a href={repository}>GitHub</a>
                    </Button>
                  )}
                </m.nav>
              )}
            </AnimatePresence>
          </Sheet>
        </div>
      </div>
    </LazyMotion>
  )
}
