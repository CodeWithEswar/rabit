import type { Metadata } from "next"
import Link from "next/link"
import { RabitBrand } from "@/components/brand"
import { BackToTop } from "@/components/landing/back-to-top"
import { LandingContent } from "@/components/landing/landing-content"
import { LandingNavigation } from "@/components/landing/landing-navigation"
import { LandingPointer } from "@/components/landing/landing-pointer"
import { ParticleStory } from "@/components/landing/particle-story/story"
import { RabitAnchorLink } from "@/components/rabit-anchor-link"
import { getRabitAsset } from "@/lib/assets"
import { docsOrigin, repository } from "@/lib/docs/site"
import { docsSearchPages, docsSource } from "@/lib/docs/source"
import "@rabit/content/styles.css"
import "katex/dist/katex.min.css"
import "@/styles/particle-story.css"
import "@/styles/landing.css"
import "@/styles/landing-scenes.css"

const title = "Rabit — Computer Science, DSA & System Design"
const description =
  "Follow your curiosity through computer science fundamentals, algorithms, system design and interactive technical documentation."
const social = getRabitAsset("social-mark")

export const metadata: Metadata = {
  title: { absolute: title },
  description,
  alternates: docsOrigin
    ? { canonical: new URL("/", docsOrigin).href }
    : undefined,
  openGraph: {
    title,
    description,
    type: "website",
    images: [
      {
        url: social.path,
        width: social.width,
        height: social.height,
        alt: social.alt,
      },
    ],
  },
  twitter: { card: "summary", title, description, images: [social.path] },
}

export default function Home() {
  const start = docsSource.getPage(["getting-started"])?.url ?? "/docs"
  const contribution = docsSource.getPage(["authoring"])?.url ?? "/docs"
  return (
    <div className="rabit-home">
      <a href="#rabit" className="cinema-skip">
        Skip to content
      </a>
      <header className="home-global-header">
        <div className="home-header-inner">
          <RabitBrand home className="home-brand" />
          <LandingNavigation
            repository={repository}
            start={start}
            pages={docsSearchPages}
          />
        </div>
      </header>
      <main>
        <ParticleStory start={start} />
        <LandingContent start={start} contribution={contribution} />
      </main>
      <footer className="cinema-footer">
        <div className="home-footer-inner">
          <div className="home-footer-brand">
            <RabitBrand decorative className="home-brand" />
            <span>Learn. Build. Evolve.</span>
          </div>
          <nav aria-label="Footer">
            <Link href="/docs">Documentation</Link>
            <RabitAnchorLink href="#learn">Learn</RabitAnchorLink>
            <Link href="/design-system">Design system</Link>
          </nav>
          <div className="home-footer-end">
            <small>© {new Date().getUTCFullYear()} Rabit</small>
            <BackToTop />
          </div>
        </div>
      </footer>
      <LandingPointer />
    </div>
  )
}
