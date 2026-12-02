// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"

import fs from "node:fs"
import path from "node:path"
import {
  findAptitudeLesson,
  findCommonMistakeById,
  findFormulaById,
  findShortcutById,
  findTsdQuestionById,
  findWorkedExampleById,
  tsdLessons,
} from "@rabit/aptitude-engine"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it } from "vitest"
import {
  AptitudeTopicHero,
  BoatStreamSimulator,
  CircularTrackSimulator,
  CommonMistake,
  FormulaExplorer,
  JourneySegmentExplorer,
  KnowledgeCheck,
  LearningObjectives,
  MotionVisualization,
  RaceSimulator,
  RelativeSpeedExplorer,
  ShortcutTechnique,
  TrainCrossingSimulator,
  UnitConverter,
  WorkedExample,
} from "@/components/mdx/aptitude"
import { FormulaLibraryView } from "@/features/aptitude/components/formula-explorer"
import { buildCoreCommandItems } from "@/features/search/providers"
import type { ThemeLibrary } from "@/lib/theme/storage"

globalThis.ResizeObserver ??= class ResizeObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
}

afterEach(cleanup)

describe("Phase 24.0 + 24.2.01 — Aptitude Web, MDX Corpus & Interactive Labs", () => {
  it("validates all 12 MDX files have unique IDs and valid engine references", () => {
    const contentDir = path.resolve(
      process.cwd(),
      "content/aptitude/non-verbal/quantitative/time-speed-distance",
    )
    const files = fs.readdirSync(contentDir).filter((f) => f.endsWith(".mdx"))
    expect(files).toHaveLength(12)

    const seenIds = new Set<string>()
    for (const file of files) {
      const raw = fs.readFileSync(path.join(contentDir, file), "utf8")
      const idMatch = /^id:\s*(.+)$/m.exec(raw)
      expect(idMatch, `${file} missing id`).toBeTruthy()
      const articleId = idMatch![1]!.trim()
      expect(seenIds.has(articleId), `Duplicate id ${articleId}`).toBe(false)
      seenIds.add(articleId)

      for (const m of raw.matchAll(/formulaId="([^"]+)"/g)) {
        expect(
          findFormulaById(m[1]!),
          `${file}: invalid formulaId ${m[1]}`,
        ).toBeTruthy()
      }
      for (const m of raw.matchAll(/exampleId="([^"]+)"/g)) {
        expect(
          findWorkedExampleById(m[1]!),
          `${file}: invalid exampleId ${m[1]}`,
        ).toBeTruthy()
      }
      for (const m of raw.matchAll(/techniqueId="([^"]+)"/g)) {
        expect(
          findShortcutById(m[1]!),
          `${file}: invalid techniqueId ${m[1]}`,
        ).toBeTruthy()
      }
      for (const m of raw.matchAll(/mistakeId="([^"]+)"/g)) {
        expect(
          findCommonMistakeById(m[1]!),
          `${file}: invalid mistakeId ${m[1]}`,
        ).toBeTruthy()
      }
      for (const m of raw.matchAll(/questionId="([^"]+)"/g)) {
        expect(
          findTsdQuestionById(m[1]!),
          `${file}: invalid questionId ${m[1]}`,
        ).toBeTruthy()
      }
      for (const m of raw.matchAll(/lessonId="([^"]+)"/g)) {
        if (m[1] !== "all") {
          expect(
            findAptitudeLesson(m[1]!),
            `${file}: invalid lessonId ${m[1]}`,
          ).toBeTruthy()
        }
      }
    }

    for (const lesson of tsdLessons) {
      const mdxName = path.basename(lesson.contentPath)
      expect(files).toContain(mdxName)
    }
  })

  it("registers all 13 Aptitude Command Center commands and search aliases", () => {
    const emptyLib = {
      version: 1,
      active: null,
      themes: [],
      favorites: [],
      recent: [],
    } as unknown as ThemeLibrary
    const items = buildCoreCommandItems({
      pathname: "/aptitude",
      authenticated: false,
      hasThemeDraft: false,
      hasPreviewPane: false,
      isDesktop: true,
      library: emptyLib,
      setPreference: () => {},
      applyTheme: () => {},
      requestConfirmation: () => {},
      onOpenNestedView: () => {},
      onTogglePreviewPane: () => {},
      onCopyUrl: () => {},
      onNavigate: () => {},
      onNotify: () => {},
      onStorageChange: () => {},
      contextualItems: [],
    })

    const titles = new Set(items.map((i) => i.title))
    for (const expectedTitle of [
      "Open Aptitude",
      "Open Quantitative Aptitude",
      "Learn Time, Speed and Distance",
      "Open Formula Reference",
      "Open Motion Laboratory",
      "Convert Speed Units",
      "Explore Average Speed",
      "Explore Relative Speed",
      "Open Train Simulator",
      "Open Boats and Streams",
      "Open Race Simulator",
      "Start Aptitude Practice",
      "Continue Aptitude Learning",
    ]) {
      expect(
        titles.has(expectedTitle),
        `Missing command: ${expectedTitle}`,
      ).toBe(true)
    }
  })

  it("renders UnitConverter & FormulaExplorer with live calculation and invalid-input rejection", () => {
    render(<UnitConverter dimension="speed" />)
    expect(screen.getByTestId("apt-uc-result")).toHaveTextContent("20 m/s")
    fireEvent.click(screen.getByRole("button", { name: "Swap units" }))
    expect(screen.getByTestId("apt-uc-result")).toHaveTextContent("259.2 km/h")

    render(<FormulaExplorer formulaId="tsd-distance" />)
    expect(screen.getByTestId("apt-fe-result")).toHaveTextContent("150 km")
    fireEvent.change(screen.getByLabelText("Speed value"), {
      target: { value: "-50" },
    })
    expect(screen.queryByTestId("apt-fe-result")).toBeNull()
    expect(screen.getByRole("alert")).toHaveTextContent(/cannot be negative/i)
  })

  it("renders simulators, FormulaLibraryView, pedagogical blocks & KnowledgeCheck interactively", () => {
    render(<AptitudeTopicHero topicId="time-speed-distance" />)
    expect(screen.getByTestId("apt-topic-hero")).toBeInTheDocument()

    render(<LearningObjectives lessonId="tsd-fundamentals" />)
    expect(
      screen.getByTestId("apt-objectives-tsd-fundamentals"),
    ).toBeInTheDocument()

    render(<FormulaLibraryView />)
    expect(
      screen.getByRole("columnheader", { name: "Formula" }),
    ).toBeInTheDocument()

    render(<MotionVisualization scenarioId="constant-speed" />)
    expect(screen.getByTestId("apt-motion-explorer")).toBeInTheDocument()

    render(<RelativeSpeedExplorer initialScenario="toward" />)
    expect(screen.getByTestId("apt-relative-explorer")).toBeInTheDocument()

    render(<JourneySegmentExplorer />)
    expect(screen.getByTestId("apt-jse-overall")).toHaveTextContent("45 km/h")

    render(<TrainCrossingSimulator preset="platform" />)
    expect(screen.getByTestId("apt-train-time")).toHaveTextContent("20 s")

    render(<BoatStreamSimulator defaultDirection="downstream" />)
    expect(screen.getByTestId("apt-boat-simulator")).toBeInTheDocument()

    render(<RaceSimulator />)
    expect(screen.getByTestId("apt-race-margin")).toHaveTextContent("20 m")

    render(<CircularTrackSimulator defaultDirection="same" />)
    expect(screen.getByTestId("apt-circ-first")).toHaveTextContent("200 s")

    render(<WorkedExample exampleId="tsd-train-001" />)
    fireEvent.click(
      screen.getByRole("button", {
        name: /Reveal step-by-step worked solution/i,
      }),
    )
    expect(screen.getByText(/Final Answer: 20 s/)).toBeInTheDocument()

    render(<ShortcutTechnique techniqueId="tsd-sc-unit" />)
    expect(screen.getByTestId("shortcut-tsd-sc-unit")).toBeInTheDocument()

    render(<CommonMistake mistakeId="tsd-cm-arithmetic-avg" />)
    expect(
      screen.getByTestId("common-mistake-tsd-cm-arithmetic-avg"),
    ).toBeInTheDocument()

    render(<KnowledgeCheck questionId="q-tsd-fund-01" />)
    fireEvent.change(screen.getByLabelText("Knowledge check answer"), {
      target: { value: "150 km" },
    })
    fireEvent.click(screen.getByRole("button", { name: "Check answer" }))
    expect(
      screen.getByTestId("apt-kc-feedback-q-tsd-fund-01"),
    ).toHaveTextContent(/Correct/i)
  }, 15_000)
})
