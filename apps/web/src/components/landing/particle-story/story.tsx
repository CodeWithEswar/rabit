import { Button } from "@rabit/ui"
import { Icon } from "@rabit/ui/icons"
import Link from "next/link"
import { RabitWordmark } from "@/components/brand"
import { RabitIllustration } from "@/components/illustrations"
import { RabitAnchorLink } from "@/components/rabit-anchor-link"
import { particleAssets } from "@/lib/assets"
import { LandingReveal } from "../landing-motion"
import { ParticleStage } from "./stage"

export function ParticleStory({ start }: { start: string }) {
  return (
    <div className="cinema-story" data-particle-story>
      <ParticleStage assets={particleAssets} />

      <section
        id="rabit"
        className="cinema-opening"
        data-particle-chapter="0"
        data-scroll-label="Rabit"
        aria-labelledby="cinema-title"
        tabIndex={-1}
      >
        <RabitWordmark className="cinema-wordmark" decorative />
        <div className="cinema-opening-copy">
          <p className="home-kicker">Learn. Build. Evolve.</p>
          <LandingReveal kind="heading" immediate>
            <h1 className="cinema-opening-heading" id="cinema-title">
              Follow your curiosity.
            </h1>
          </LandingReveal>
          <LandingReveal kind="copy" immediate>
            <p className="cinema-opening-description">
              Your next rabbit hole starts here.
            </p>
          </LandingReveal>
          <div className="cinema-opening-action">
            <Button asChild size="lg">
              <RabitAnchorLink href="#discover" data-magnetic="">
                Enter the rabbit hole <Icon name="arrow" size={18} />
              </RabitAnchorLink>
            </Button>
            <Button asChild size="lg" variant="secondary">
              <Link href="/docs">Explore documentation</Link>
            </Button>
          </div>
        </div>
      </section>

      <section
        id="discover"
        className="cinema-chapter cinema-centered"
        data-particle-chapter="1"
        data-scroll-label="Discover"
        aria-labelledby="discover-title"
      >
        <div className="cinema-caption">
          <p className="cinema-index">
            01 <span /> Discover
          </p>
          <h2 id="discover-title">Everything begins with curiosity.</h2>
          <p>
            Every algorithm, every application, and every great system starts
            with a question. Explore the fundamentals and understand what
            happens beneath the surface.
          </p>
          <Button asChild variant="secondary">
            <RabitAnchorLink href="#learn">
              Explore the knowledge library <Icon name="arrow" size={16} />
            </RabitAnchorLink>
          </Button>
        </div>
        <div className="cinema-fallback">
          <RabitIllustration name="welcome" size="xl" decorative />
        </div>
      </section>

      <section
        id="understand"
        className="cinema-chapter cinema-centered"
        data-particle-chapter="2"
        data-scroll-label="Understand"
        aria-labelledby="understand-title"
      >
        <div className="cinema-fallback">
          <RabitIllustration name="documentation" size="xl" decorative />
        </div>
        <div className="cinema-caption">
          <p className="cinema-index">
            02 <span /> Understand
          </p>
          <h2 id="understand-title">Knowledge is connected.</h2>
          <p>
            Data structures, algorithms, operating systems, databases, and
            networks form the foundations of modern software. Discover how they
            connect and interact.
          </p>
          <Button asChild variant="secondary">
            <RabitAnchorLink href="#practice">
              Try the algorithm lab <Icon name="arrow" size={16} />
            </RabitAnchorLink>
          </Button>
        </div>
      </section>

      <section
        id="build"
        className="cinema-chapter cinema-centered"
        data-particle-chapter="3"
        data-scroll-label="Build"
        aria-labelledby="build-title"
      >
        <div className="cinema-fallback">
          <RabitIllustration name="get-started" size="xl" decorative />
        </div>
        <div className="cinema-caption">
          <p className="cinema-index">
            03 <span /> Build
          </p>
          <h2 id="build-title">Build what matters.</h2>
          <p>
            Develop the understanding to solve problems, design systems, and
            turn ideas into useful software.
          </p>
          <div className="cinema-chapter-actions">
            <Button asChild size="lg">
              <Link href={start}>
                Start learning <Icon name="arrow" size={18} />
              </Link>
            </Button>
          </div>
        </div>
      </section>
    </div>
  )
}
