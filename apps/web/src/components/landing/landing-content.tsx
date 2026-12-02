import {
  CodeGroup,
  MarkdownRenderer,
  Mermaid,
  StaticTechnicalTable,
} from "@rabit/content"
import { highlightCode } from "@rabit/content/highlight"
import {
  BevelFrame,
  Button,
  SidebarItem,
  SidebarSection,
  Surface,
} from "@rabit/ui"
import { Icon } from "@rabit/ui/icons"
import Link from "next/link"
import type { CSSProperties } from "react"
import { RabitIllustration } from "@/components/illustrations"
import { RabitAnchorLink } from "@/components/rabit-anchor-link"
import { binarySearchFrames, sortedValues } from "@/lib/landing/examples"
import { docsSubjects } from "@/lib/docs/source"
import {
  DeferredDemo,
  FinalPortal,
  LandingTabs,
  LearningJourney,
  RabitGesture,
} from "./landing-interactions"
import { LandingReveal, ScrollStack } from "./landing-motion"
import { LessonScene } from "./lesson-scene"
import { MotionCarousel } from "./motion-carousel"

const snippets = [
  {
    language: "typescript",
    filename: "binary-search.ts",
    code: `function search(values: number[], target: number) {
  let left = 0
  let right = values.length - 1

  while (left <= right) {
    const mid = left + Math.floor((right - left) / 2)
    if (values[mid] === target) return mid
    if (values[mid]! < target) left = mid + 1
    else right = mid - 1
  }
  return -1
}`,
  },
  {
    language: "python",
    filename: "binary_search.py",
    code: `def search(values, target):
    left, right = 0, len(values) - 1

    while left <= right:
        mid = left + (right - left) // 2
        if values[mid] == target:
            return mid
        if values[mid] < target:
            left = mid + 1
        else:
            right = mid - 1
    return -1`,
  },
] as const

const previewSteps = [
  {
    id: "markdown",
    label: "Markdown",
    title: "Build a mental model",
    detail:
      "Use a short explanation and an example to establish what the algorithm does.",
  },
  {
    id: "code",
    label: "Code",
    title: "Inspect the implementation",
    detail:
      "Switch between TypeScript and Python, follow the line numbers, or open the focused code view.",
  },
  {
    id: "diagram",
    label: "Mermaid",
    title: "Follow the decisions",
    detail:
      "Trace how a match ends the search or a comparison narrows the remaining range.",
  },
  {
    id: "table",
    label: "Tables",
    title: "Compare the costs",
    detail: "Read the best and worst cases alongside their assumptions.",
  },
  {
    id: "math",
    label: "Math",
    title: "Check the calculation",
    detail:
      "Read the midpoint formula and the recurrence for the number of comparisons.",
  },
] as const

const previewOutlines = {
  markdown: [
    { id: "landing-markdown-binary-search", title: "Binary search" },
    { id: "landing-markdown-narrow-the-range", title: "Narrow the range" },
  ],
  math: [
    {
      id: "landing-math-midpoint-and-comparisons",
      title: "Midpoint and comparisons",
    },
  ],
} as const satisfies Partial<
  Record<
    (typeof previewSteps)[number]["id"],
    readonly { id: string; title: string }[]
  >
>

export async function LandingContent({
  start,
  contribution,
}: {
  start: string
  contribution: string
}) {
  const examples = await Promise.all(
    snippets.map(async (snippet) => ({
      ...snippet,
      meta: "numbers",
      tokens: await highlightCode(snippet.code, snippet.language),
    })),
  )
  const preview = [
    <MarkdownRenderer
      key="markdown"
      idPrefix="landing-markdown-"
      source={
        "## Binary search\n\nBinary search locates a value in a **sorted array** by comparing it with the midpoint. Each comparison discards half the remaining range.\n\n### Narrow the range\n\n- If the target is larger, search the right half.\n- If it is smaller, search the left half.\n- Stop when the value is found or the range is empty."
      }
    />,
    <CodeGroup key="code" examples={examples} />,
    <Mermaid
      key="diagram"
      title="Binary search decisions"
      source={
        "flowchart TD\n  A[Inspect midpoint] --> B{Compare with target}\n  B -->|Equal| C[Return index]\n  B -->|Smaller| D[Keep right half]\n  B -->|Larger| E[Keep left half]\n  D --> A\n  E --> A"
      }
    />,
    <StaticTechnicalTable key="table" title="Binary search costs">
      <thead>
        <tr>
          <th scope="col">Case</th>
          <th scope="col">Cost</th>
          <th scope="col">Condition</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td>Best</td>
          <td>O(1)</td>
          <td>The first midpoint is the target</td>
        </tr>
        <tr>
          <td>Worst</td>
          <td>O(log n)</td>
          <td>The range halves at each comparison</td>
        </tr>
        <tr>
          <td>Extra space</td>
          <td>O(1)</td>
          <td>The implementation is iterative</td>
        </tr>
      </tbody>
    </StaticTechnicalTable>,
    <MarkdownRenderer
      key="math"
      idPrefix="landing-math-"
      source={
        "## Midpoint and comparisons\n\n$$\nm = l + \\left\\lfloor\\frac{r-l}{2}\\right\\rfloor\n$$\n\nRounding down picks a valid index. The worst-case recurrence is $T(n)=T(\\lfloor n/2 \\rfloor)+1$."
      }
    />,
  ]
  const searchFrame = binarySearchFrames(sortedValues, 42)[1]!
  const codeExcerpt = snippets[0].code.split("\n").slice(5, 9)
  const excerptTokens = examples[0]?.tokens?.slice(5, 9)
  const stack = [
    {
      chapter: "Discover",
      title: "Start with a question.",
      detail:
        "Begin with a published guide and see how its ideas connect. Each subject has a clear starting point.",
      href: start,
      action: "Open the guide",
      visual: (
        <div className="home-panel-visual">
          <header>
            <span>Rabit Docs</span>
            <span>{docsSubjects.length} subjects</span>
          </header>
          <LessonScene kind="discover" />
          <ul className="home-panel-routes">
            {docsSubjects.map(({ href, title, count }) => (
              <li key={href}>
                <Icon name="book" size={16} /> {title} <span>{count}</span>
              </li>
            ))}
          </ul>
        </div>
      ),
    },
    {
      chapter: "Understand",
      title: "Read the decision.",
      detail:
        "Pair an explanation with the exact lines that calculate the midpoint and decide which direction to search.",
      href: "#docs-preview",
      action: "Open the documentation preview",
      visual: (
        <div className="home-panel-visual">
          <header>
            <span>{snippets[0].filename}</span>
            <span>TypeScript</span>
          </header>
          <LessonScene kind="understand" />
          <pre
            data-native-scrollbar="compact"
            tabIndex={0}
            role="region"
            aria-label="Binary search code excerpt"
          >
            <code className="rc-code-text">
              {codeExcerpt.map((line, index) => (
                <span className="home-excerpt-line" key={index}>
                  {excerptTokens?.[index]?.map(
                    ({ text, dark, light }, token) => (
                      <span
                        key={token}
                        style={
                          {
                            "--syntax-dark": dark,
                            "--syntax-light": light,
                          } as CSSProperties
                        }
                      >
                        {text}
                      </span>
                    ),
                  ) ?? line}
                  {index < codeExcerpt.length - 1 && "\n"}
                </span>
              ))}
            </code>
          </pre>
        </div>
      ),
    },
    {
      chapter: "Practice",
      title: "Try a comparison.",
      detail:
        "Choose a target in the lab. Follow the midpoint, halve the range, and see the actual result.",
      href: "#practice",
      action: "Open the algorithm lab",
      visual: (
        <div className="home-panel-visual">
          <header>
            <span>Binary search</span>
            <span>Target 42</span>
          </header>
          <LessonScene kind="practice" />
          <p className="home-panel-caption">
            42 is greater than {sortedValues[searchFrame.middle!]}. Keep the
            right half.
          </p>
        </div>
      ),
    },
    {
      chapter: "Build",
      title: "Follow the request.",
      detail:
        "Trace an article through the gateway, service, and cache. Compare the paths for a hit and a miss.",
      href: "#architecture",
      action: "Open the request simulation",
      visual: (
        <div className="home-panel-visual">
          <header>
            <span>Article request</span>
            <span>Cache hit</span>
          </header>
          <LessonScene kind="build" />
          <p className="home-panel-caption">
            A cache hit lets the service return the article directly.
          </p>
        </div>
      ),
    },
  ]
  const subjectHeading = (
    <div className="home-intro">
      <p className="home-kicker">The knowledge library</p>
      <LandingReveal kind="heading">
        <h2 id="learn-title">Every subject. A new rabbit hole.</h2>
      </LandingReveal>
      <p>
        Start with the published guides and follow the ideas that connect them.
      </p>
    </div>
  )
  return (
    <div className="home-content">
      <section
        className="home-section home-editorial"
        data-home-field="dots"
        id="learn"
        aria-labelledby="learn-title"
      >
        {docsSubjects.length ? (
          <MotionCarousel
            label="Published subjects"
            header={subjectHeading}
            slides={docsSubjects.map(({ href, title, description, count }) => ({
              id: href,
              href,
              title,
              description,
              note: `${count} ${count === 1 ? "article" : "articles"}`,
              art: (
                <LessonScene
                  kind={href === "/docs/authoring" ? "author" : "discover"}
                />
              ),
            }))}
          />
        ) : (
          <>
            {subjectHeading}
            <Button asChild variant="secondary">
              <Link href="/docs">
                Explore documentation <Icon name="arrow" size={16} />
              </Link>
            </Button>
          </>
        )}
      </section>

      <section
        className="home-section home-showcase home-editorial"
        data-home-field="grid"
        id="docs-preview"
        data-preview-scene
        aria-labelledby="showcase-title"
      >
        <div className="home-intro">
          <p className="home-kicker">Rabit Docs</p>
          <LandingReveal kind="heading">
            <h2 id="showcase-title">Read the idea. See it work.</h2>
          </LandingReveal>
          <p>
            Follow one algorithm through five formats in Rabit’s documentation
            engine.
          </p>
          <Button asChild variant="secondary">
            <Link href="/docs">
              Open Rabit Docs <Icon name="arrow" size={16} />
            </Link>
          </Button>
        </div>
        <div className="home-showcase-body">
          <div className="home-preview-steps">
            {previewSteps.map(({ id, title, detail, label }) => (
              <section data-preview={id} key={id}>
                <span className="home-preview-label">{label}</span>
                <div>
                  <h3>{title}</h3>
                  <p>{detail}</p>
                </div>
              </section>
            ))}
          </div>
          <LandingTabs
            title="Documentation preview"
            tabs={previewSteps.map(({ id, label }, index) => ({
              id,
              label,
              content: preview[index],
              outline:
                id === "markdown" || id === "math"
                  ? previewOutlines[id]
                  : undefined,
            }))}
            sidebar={
              <nav
                className="home-preview-sidebar"
                aria-label="Documentation previews"
              >
                <SidebarSection label="Published guides">
                  {docsSubjects.map(({ href, title }) => (
                    <SidebarItem
                      key={href}
                      href={href}
                      icon={<Icon name="book" size={12} />}
                    >
                      {title}
                    </SidebarItem>
                  ))}
                </SidebarSection>
              </nav>
            }
            scrollDriven
          />
        </div>
      </section>

      <section
        className="home-section home-editorial home-learning"
        aria-labelledby="features-title"
      >
        <div className="home-intro">
          <p className="home-kicker">The Rabit experience</p>
          <LandingReveal kind="heading">
            <h2 id="features-title">From curiosity to capability.</h2>
          </LandingReveal>
          <p>Explore an idea, see how it works, and try it yourself.</p>
        </div>
        <ScrollStack
          panels={stack.map(
            ({ chapter, title, detail, href, action, visual }, index) => (
              <BevelFrame
                as="article"
                key={chapter}
                className="home-feature"
                data-landing-spotlight=""
                innerClassName="home-feature-content"
              >
                <div>
                  <p className="home-kicker">
                    {String(index + 1).padStart(2, "0")} / {chapter}
                  </p>
                  <h3>{title}</h3>
                  <p>{detail}</p>
                  <Button asChild variant="secondary">
                    {href.startsWith("#") ? (
                      <RabitAnchorLink href={href}>
                        {action} <Icon name="arrow" size={16} />
                      </RabitAnchorLink>
                    ) : (
                      <Link href={href}>
                        {action} <Icon name="arrow" size={16} />
                      </Link>
                    )}
                  </Button>
                </div>
                {visual}
              </BevelFrame>
            ),
          )}
        />
      </section>

      <section
        className="home-section home-split"
        id="practice"
        data-home-field="grid"
        aria-labelledby="practice-title"
      >
        <div className="home-intro">
          <p className="home-kicker">Algorithm lab</p>
          <LandingReveal kind="heading">
            <h2 id="practice-title">Search half at a time.</h2>
          </LandingReveal>
          <p>
            Choose a target and step through binary search. Rabit follows the
            midpoint while the range shrinks.
          </p>
        </div>
        <LandingReveal kind="demo">
          <DeferredDemo kind="search" />
        </LandingReveal>
      </section>

      <section
        className="home-section"
        id="architecture"
        data-home-field="grid"
        aria-labelledby="architecture-title"
      >
        <div className="home-intro home-wide-intro">
          <p className="home-kicker">System design</p>
          <LandingReveal kind="heading">
            <h2 id="architecture-title">Trace a request.</h2>
          </LandingReveal>
          <p>
            Follow a document request and compare what happens on a cache hit
            and a cache miss.
          </p>
        </div>
        <LandingReveal kind="demo">
          <DeferredDemo kind="architecture" />
        </LandingReveal>
      </section>

      <section
        className="home-section home-editorial"
        data-home-field="dots"
        aria-labelledby="journey-title"
      >
        <div className="home-intro">
          <LandingReveal kind="heading">
            <h2 id="journey-title">One concept leads to another.</h2>
          </LandingReveal>
          <p>Follow the published guides in their documentation order.</p>
        </div>
        <LearningJourney
          steps={docsSubjects
            .slice(0, 4)
            .map(({ href, title }) => ({ href, title }))}
        />
      </section>

      <section
        className="home-section home-split home-capabilities"
        aria-labelledby="workspace-title"
      >
        <div className="home-intro">
          <LandingReveal kind="heading">
            <h2 id="workspace-title">Make room to think.</h2>
          </LandingReveal>
          <p>
            Make Rabit Docs easier to read with focus mode, adjustable width,
            and code line numbers.
          </p>
          <Button asChild variant="secondary">
            <Link href="/docs/getting-started/reading">
              Open reading preferences <Icon name="arrow" size={16} />
            </Link>
          </Button>
        </div>
        <Surface variant="raised" className="home-reader">
          <h3>Reading tools</h3>
          <ul>
            <li>
              <Icon name="book" size={16} /> Focus mode
            </li>
            <li>
              <Icon name="expand" size={16} /> Adjustable reading width
            </li>
            <li>
              <Icon name="code" size={16} /> Code line numbers
            </li>
          </ul>
          <Surface variant="inset" className="home-capabilities-planned">
            <p className="home-kicker">Planned</p>
            <p>
              Notes, bookmarks, reading history, saved code, and learning
              progress.
            </p>
            <RabitGesture gesture="focus" />
          </Surface>
        </Surface>
      </section>

      <section
        className="home-section"
        id="community"
        aria-labelledby="community-title"
      >
        <Surface variant="raised" className="home-community">
          <div className="home-intro">
            <LandingReveal kind="heading">
              <h2 id="community-title">Knowledge grows when shared.</h2>
            </LandingReveal>
            <p>
              Start by contributing to the documentation. Article discussions
              and technical questions are planned.
            </p>
            <Button asChild variant="secondary">
              <Link href={contribution}>
                Read the authoring guide <Icon name="arrow" size={16} />
              </Link>
            </Button>
          </div>
          <RabitIllustration name="no-discussions" decorative size="lg" />
        </Surface>
      </section>

      <section
        className="home-section home-final home-editorial"
        data-home-field="portal"
        aria-labelledby="final-title"
      >
        <div className="home-intro">
          <LandingReveal kind="heading">
            <h2 id="final-title">Your next rabbit hole starts here.</h2>
          </LandingReveal>
          <p>
            Pick a guide and follow the idea all the way to the implementation.
          </p>
          <div className="home-final-actions">
            <Button asChild size="lg">
              <Link href={start} data-magnetic="">
                Start exploring <Icon name="arrow" size={18} />
              </Link>
            </Button>
            <Button asChild size="lg" variant="secondary">
              <Link href="/docs">Browse the docs</Link>
            </Button>
          </div>
        </div>
        <FinalPortal />
      </section>
    </div>
  )
}
