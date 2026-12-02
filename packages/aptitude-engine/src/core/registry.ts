import type {
  AptitudeCategory,
  AptitudeCategoryDefinition,
  AptitudeLesson,
  AptitudeTopic,
} from "./contracts"

export const TSD_TOPIC_BASE_PATH =
  "/aptitude/non-verbal/quantitative/time-speed-distance" as const

export const aptitudeCategories: readonly AptitudeCategoryDefinition[] = [
  {
    id: "verbal",
    slug: "verbal",
    title: "Verbal",
    description:
      "Reading comprehension, vocabulary, sentence structure, grammar, and verbal analogies.",
  },
  {
    id: "non-verbal",
    slug: "non-verbal",
    title: "Non-Verbal",
    description:
      "Numerical reasoning and quantitative problem solving organized under Quantitative Aptitude.",
    subcategories: [
      {
        id: "quantitative",
        slug: "quantitative",
        title: "Quantitative Aptitude",
        description:
          "Mathematical modeling, proportional reasoning, speed-time-work models, probability, and data interpretation.",
        category: "non-verbal",
      },
    ],
  },
  {
    id: "reasoning",
    slug: "reasoning",
    title: "Reasoning",
    description:
      "Logical, analytical, deduction, series, spatial, and visual reasoning.",
  },
] as const

export const tsdLessons: readonly AptitudeLesson[] = [
  {
    id: "tsd-introduction",
    articleKey: "aptitude.tsd.introduction",
    topicId: "time-speed-distance",
    slug: "introduction",
    title: "Introduction",
    order: 1,
    difficulty: "beginner",
    objectives: [
      "Understand how speed, distance, and elapsed time relate under uniform motion",
      "Distinguish distance from displacement and scalar speed from signed velocity",
      "Navigate lessons, formula explorer, motion simulator, and structured practice",
    ],
    estimatedMinutes: 8,
    contentPath: "non-verbal/quantitative/time-speed-distance/index.mdx",
    href: TSD_TOPIC_BASE_PATH,
    published: true,
  },
  {
    id: "tsd-fundamentals",
    articleKey: "aptitude.tsd.fundamentals",
    topicId: "time-speed-distance",
    slug: "fundamentals",
    title: "Fundamentals",
    order: 2,
    difficulty: "beginner",
    objectives: [
      "Derive and rearrange v = d / t, d = v × t, and t = d / v without unit errors",
      "Identify direct and inverse proportionality under fixed time or fixed distance",
      "Interpret slopes and areas on distance-time and speed-time graphs",
    ],
    estimatedMinutes: 12,
    contentPath: "non-verbal/quantitative/time-speed-distance/fundamentals.mdx",
    href: `${TSD_TOPIC_BASE_PATH}/fundamentals`,
    published: true,
  },
  {
    id: "tsd-unit-conversion",
    articleKey: "aptitude.tsd.unit-conversion",
    topicId: "time-speed-distance",
    slug: "unit-conversion",
    title: "Unit Conversion",
    order: 3,
    difficulty: "beginner",
    objectives: [
      "Derive exact 5/18 and 18/5 multipliers between km/h and m/s",
      "Convert fluently among mm, cm, m, km, miles, seconds, minutes, hours, and days",
      "Express fractional hours accurately as mixed h-min-s durations",
    ],
    estimatedMinutes: 10,
    contentPath: "non-verbal/quantitative/time-speed-distance/unit-conversion.mdx",
    href: `${TSD_TOPIC_BASE_PATH}/unit-conversion`,
    published: true,
  },
  {
    id: "tsd-average-speed",
    articleKey: "aptitude.tsd.average-speed",
    topicId: "time-speed-distance",
    slug: "average-speed",
    title: "Average Speed",
    order: 4,
    difficulty: "intermediate",
    objectives: [
      "Compute overall average speed strictly as total distance divided by total elapsed time",
      "Prove why 2ab/(a+b) applies only to equal-distance pairs and (a+b)/2 to equal-time pairs",
      "Separate moving time from stationary waiting/rest intervals in multi-leg trips",
    ],
    estimatedMinutes: 15,
    contentPath: "non-verbal/quantitative/time-speed-distance/average-speed.mdx",
    href: `${TSD_TOPIC_BASE_PATH}/average-speed`,
    published: true,
  },
  {
    id: "tsd-relative-speed",
    articleKey: "aptitude.tsd.relative-speed",
    topicId: "time-speed-distance",
    slug: "relative-speed",
    title: "Relative Speed",
    order: 5,
    difficulty: "intermediate",
    objectives: [
      "Formulate signed collinear relative velocity vA - vB and speed magnitude |vA - vB|",
      "Recognize why approach vs. separation depends on initial positions as well as direction",
      "Simulate collinear motion with opposite, same-direction, and equal-speed cases",
    ],
    estimatedMinutes: 14,
    contentPath: "non-verbal/quantitative/time-speed-distance/relative-speed.mdx",
    href: `${TSD_TOPIC_BASE_PATH}/relative-speed`,
    published: true,
  },
  {
    id: "tsd-speed-time-ratios",
    articleKey: "aptitude.tsd.speed-time-ratios",
    topicId: "time-speed-distance",
    slug: "speed-time-ratios",
    title: "Speed and Time Ratios",
    order: 6,
    difficulty: "intermediate",
    objectives: [
      "Invert speed ratios into travel-time ratios over equal positive distances",
      "Derive exact percentage time changes 100p/(100+p) and 100p/(100-p)",
      "Solve early-arrival and late-arrival scheduled journey problems algebraically",
    ],
    estimatedMinutes: 15,
    contentPath: "non-verbal/quantitative/time-speed-distance/speed-time-ratios.mdx",
    href: `${TSD_TOPIC_BASE_PATH}/speed-time-ratios`,
    published: true,
  },
  {
    id: "tsd-meeting-overtaking",
    articleKey: "aptitude.tsd.meeting-overtaking",
    topicId: "time-speed-distance",
    slug: "meeting-overtaking",
    title: "Meeting and Overtaking",
    order: 7,
    difficulty: "intermediate",
    objectives: [
      "Solve position equations xA(t) = xB(t) and reject negative or divergent meeting times",
      "Model staggered / delayed departures using piecewise position functions",
      "Compute meeting timestamps, positions, and individual distances covered",
    ],
    estimatedMinutes: 16,
    contentPath: "non-verbal/quantitative/time-speed-distance/meeting-overtaking.mdx",
    href: `${TSD_TOPIC_BASE_PATH}/meeting-overtaking`,
    published: true,
  },
  {
    id: "tsd-trains",
    articleKey: "aptitude.tsd.trains",
    topicId: "time-speed-distance",
    slug: "trains",
    title: "Problems on Trains",
    order: 8,
    difficulty: "intermediate",
    objectives: [
      "Distinguish point obstacles (pole, standing person) from extended obstacles (platform, bridge, tunnel)",
      "Model complete crossing via rear-clearance geometry (L_train + L_obstacle)",
      "Solve two-train crossing times in opposite and same-direction configurations",
    ],
    estimatedMinutes: 18,
    contentPath: "non-verbal/quantitative/time-speed-distance/trains.mdx",
    href: `${TSD_TOPIC_BASE_PATH}/trains`,
    published: true,
  },
  {
    id: "tsd-boats-streams",
    articleKey: "aptitude.tsd.boats-streams",
    topicId: "time-speed-distance",
    slug: "boats-streams",
    title: "Boats and Streams",
    order: 9,
    difficulty: "intermediate",
    objectives: [
      "Combine boat still-water speed u and stream speed v into u+v and u-v ground speeds",
      "Recover u = (D+U)/2 and v = (D-U)/2 from measured downstream and upstream speeds",
      "Identify impossible upstream progress when u <= v",
    ],
    estimatedMinutes: 14,
    contentPath: "non-verbal/quantitative/time-speed-distance/boats-streams.mdx",
    href: `${TSD_TOPIC_BASE_PATH}/boats-streams`,
    published: true,
  },
  {
    id: "tsd-races",
    articleKey: "aptitude.tsd.races",
    topicId: "time-speed-distance",
    slug: "races",
    title: "Races",
    order: 10,
    difficulty: "advanced",
    objectives: [
      "Translate 'beats by distance d' into speed ratios L : (L - d) for equal starts",
      "Analyze head-start races using actual remaining runner distances",
      "Compute winning margins, time gaps, and exact ties consistently",
    ],
    estimatedMinutes: 15,
    contentPath: "non-verbal/quantitative/time-speed-distance/races.mdx",
    href: `${TSD_TOPIC_BASE_PATH}/races`,
    published: true,
  },
  {
    id: "tsd-circular-tracks",
    articleKey: "aptitude.tsd.circular-tracks",
    topicId: "time-speed-distance",
    slug: "circular-tracks",
    title: "Circular Tracks",
    order: 11,
    difficulty: "advanced",
    objectives: [
      "Track modular angular position positiveModulo(x0 + v*t, C)",
      "Solve first positive meeting time anywhere and modular offset meetings",
      "Distinguish first meeting anywhere from simultaneous return to starting point via LCM of lap times",
    ],
    estimatedMinutes: 18,
    contentPath: "non-verbal/quantitative/time-speed-distance/circular-tracks.mdx",
    href: `${TSD_TOPIC_BASE_PATH}/circular-tracks`,
    published: true,
  },
  {
    id: "tsd-mixed-journeys",
    articleKey: "aptitude.tsd.mixed-journeys",
    topicId: "time-speed-distance",
    slug: "mixed-journeys",
    title: "Mixed Journey Problems",
    order: 12,
    difficulty: "advanced",
    objectives: [
      "Solve multi-stage journeys combining stops, speed changes, return trips, and delayed departures",
      "Combine train/relative speed with algebraic unknowns cleanly without misapplying shortcuts",
      "Reconcile moving average speed vs. overall elapsed speed across structured timelines",
    ],
    estimatedMinutes: 20,
    contentPath: "non-verbal/quantitative/time-speed-distance/mixed-journeys.mdx",
    href: `${TSD_TOPIC_BASE_PATH}/mixed-journeys`,
    published: true,
  },
] as const

const plannedTopic = (
  id: string,
  title: string,
  description: string,
  category: AptitudeCategory,
  subcategory?: string,
  difficulty: readonly ("beginner" | "intermediate" | "advanced")[] = ["beginner", "intermediate"],
): AptitudeTopic => ({
  id,
  slug: id,
  title,
  description,
  category,
  subcategory,
  href: subcategory
    ? `/aptitude/${category}/${subcategory}/${id}`
    : `/aptitude/${category}/${id}`,
  difficulty,
  prerequisites: category === "non-verbal" && id !== "time-speed-distance" ? ["time-speed-distance"] : [],
  lessonIds: [],
  formulaIds: [],
  visualizationIds: [],
  questionBankIds: [],
  published: false,
  version: 1,
})

export const aptitudeTopics: readonly AptitudeTopic[] = [
  // Implemented & Published (Phase 24.2.01)
  {
    id: "time-speed-distance",
    slug: "time-speed-distance",
    title: "Time, Speed & Distance",
    description:
      "Understand uniform motion, unit conversion, average speed, relative motion, trains, boats and streams, races, circular tracks, and multi-stage journeys.",
    category: "non-verbal",
    subcategory: "quantitative",
    href: TSD_TOPIC_BASE_PATH,
    difficulty: ["beginner", "intermediate", "advanced"],
    prerequisites: [],
    lessonIds: tsdLessons.map((l) => l.id),
    formulaIds: [
      "tsd-speed",
      "tsd-distance",
      "tsd-time",
      "tsd-kmph-to-mps",
      "tsd-mps-to-kmph",
      "tsd-average-speed",
      "tsd-equal-distance-avg",
      "tsd-equal-time-avg",
      "tsd-relative-velocity",
      "tsd-meeting-time",
      "tsd-ratio-inverse",
      "tsd-early-late-distance",
      "tsd-train-platform",
      "tsd-boat-stream",
      "tsd-circular-meeting",
    ],
    visualizationIds: [
      "constant-speed",
      "relative-motion",
      "journey-segments",
      "train-crossing",
      "boat-stream",
      "linear-race",
      "circular-track",
      "motion-charts",
    ],
    questionBankIds: ["tsd-core-bank"],
    published: true,
    version: 1,
  },

  // Future Quantitative Curriculum (non-verbal -> quantitative, published: false)
  plannedTopic("time-and-work", "Time and Work", "Work-rate models, efficiency ratios, alternate-day schedules, and wages.", "non-verbal", "quantitative"),
  plannedTopic("pipes-and-cisterns", "Pipes and Cisterns", "Inlet filling, outlet draining, and alternating valve systems.", "non-verbal", "quantitative"),
  plannedTopic("number-system", "Number System", "Divisibility, remainders, HCF/LCM, base systems, and modular patterns.", "non-verbal", "quantitative"),
  plannedTopic("percentages", "Percentages", "Percentage change, successive scaling, population growth, and comparisons.", "non-verbal", "quantitative"),
  plannedTopic("profit-and-loss", "Profit and Loss", "Cost price, selling price, markup, successive discounts, and margins.", "non-verbal", "quantitative"),
  plannedTopic("ratio-and-proportion", "Ratio and Proportion", "Compounded ratios, partnerships, variation, and proportional division.", "non-verbal", "quantitative"),
  plannedTopic("averages", "Averages", "Weighted means, shifting group averages, and deviation balance.", "non-verbal", "quantitative"),
  plannedTopic("mixtures-and-alligation", "Mixtures and Alligation", "Concentration balances, alligation rule, and repeated replacement.", "non-verbal", "quantitative"),
  plannedTopic("simple-interest", "Simple Interest", "Linear interest accumulation, principal-rate-time invariance, and installments.", "non-verbal", "quantitative"),
  plannedTopic("compound-interest", "Compound Interest", "Exponential compounding, effective annual rates, and CI-SI differences.", "non-verbal", "quantitative"),
  plannedTopic("probability", "Probability", "Sample spaces, conditional probability, Bayes updating, and expectation.", "non-verbal", "quantitative", ["intermediate", "advanced"]),
  plannedTopic("permutations-and-combinations", "Permutations and Combinations", "Counting principles, arrangements, circular counting, and distributions.", "non-verbal", "quantitative", ["intermediate", "advanced"]),
  plannedTopic("mensuration", "Mensuration", "2D planar geometry, 3D volumes, surface areas, and scaling laws.", "non-verbal", "quantitative"),
  plannedTopic("data-interpretation", "Data Interpretation", "Tables, line trends, stacked bars, radar breakdown, and percentage inference.", "non-verbal", "quantitative"),

  // Future Verbal Curriculum (published: false)
  plannedTopic("vocabulary", "Vocabulary", "Contextual word usage, roots, precision, and register distinctions.", "verbal"),
  plannedTopic("synonyms-and-antonyms", "Synonyms and Antonyms", "Semantic proximity, contrast clues, and register matching.", "verbal"),
  plannedTopic("reading-comprehension", "Reading Comprehension", "Thesis inference, tone analysis, structure mapping, and evidence checking.", "verbal"),
  plannedTopic("sentence-correction", "Sentence Correction", "Modifier placement, parallelism, tense agreement, and concision.", "verbal"),
  plannedTopic("grammar", "Grammar", "Clauses, subject-verb agreement, prepositions, and conditional syntax.", "verbal"),
  plannedTopic("para-jumbles", "Para Jumbles", "Discourse cohesion, pronoun referents, and logical paragraph ordering.", "verbal"),
  plannedTopic("error-spotting", "Error Spotting", "Diagnosing syntactic, idiom, and concord errors in structured prose.", "verbal"),
  plannedTopic("sentence-completion", "Sentence Completion", "Structural contrast/support clues for single and double blanks.", "verbal"),
  plannedTopic("verbal-analogies", "Verbal Analogies", "Relational mapping between semantic pairs.", "verbal"),

  // Future Reasoning Curriculum (published: false)
  plannedTopic("number-series", "Number Series", "Finite differences, alternating recurrences, and multi-rule sequences.", "reasoning"),
  plannedTopic("coding-and-decoding", "Coding and Decoding", "Bijective cipher shifts, positional transforms, and conditional symbol rules.", "reasoning"),
  plannedTopic("blood-relations", "Blood Relations", "Generational tree modeling and relational chain resolution.", "reasoning"),
  plannedTopic("direction-sense", "Direction Sense", "Signed orthogonal displacement, rotations, and shadow orientation.", "reasoning"),
  plannedTopic("seating-arrangements", "Seating Arrangements", "Linear, circular, and multi-attribute constraint satisfaction.", "reasoning", undefined, ["intermediate", "advanced"]),
  plannedTopic("syllogisms", "Syllogisms", "Set-inclusion Venn analysis and quantified categorical deduction.", "reasoning"),
  plannedTopic("logical-puzzles", "Logical Puzzles", "Scheduling, truth-tellers, and multi-table elimination.", "reasoning", undefined, ["intermediate", "advanced"]),
  plannedTopic("statement-and-conclusion", "Statement and Conclusion", "Necessary implication vs. assumption and course of action evaluation.", "reasoning"),
  plannedTopic("data-sufficiency", "Data Sufficiency", "Deciding minimal statement sufficiency without premature assumption.", "reasoning", undefined, ["intermediate", "advanced"]),
  plannedTopic("figure-series", "Figure Series", "Sequential geometric transformations, reflections, and parity shifts.", "reasoning"),
  plannedTopic("mirror-and-water-images", "Mirror and Water Images", "Vertical and horizontal reflection invariants across glyphs.", "reasoning"),
  plannedTopic("paper-folding", "Paper Folding", "Symmetry unfolding across sequential crease axes.", "reasoning"),
  plannedTopic("pattern-recognition", "Pattern Recognition", "Matrix rules, embedded figures, and spatial completion.", "reasoning"),
]

export const aptitudeLessons: readonly AptitudeLesson[] = [...tsdLessons]

export function listPublishedAptitudeTopics(category?: AptitudeCategory): AptitudeTopic[] {
  return aptitudeTopics.filter(
    (t) => t.published && (!category || t.category === category),
  )
}

export function listAllAptitudeTopics(category?: AptitudeCategory): AptitudeTopic[] {
  return aptitudeTopics.filter((t) => !category || t.category === category)
}

export function findAptitudeTopic(topicIdOrSlug: string): AptitudeTopic | undefined {
  return aptitudeTopics.find(
    (t) => t.id === topicIdOrSlug || t.slug === topicIdOrSlug,
  )
}

export function listPublishedLessonsForTopic(topicId: string): AptitudeLesson[] {
  return aptitudeLessons
    .filter((l) => l.topicId === topicId && l.published)
    .sort((a, b) => a.order - b.order)
}

export function findAptitudeLesson(lessonIdOrSlug: string): AptitudeLesson | undefined {
  return aptitudeLessons.find(
    (l) =>
      l.id === lessonIdOrSlug ||
      l.slug === lessonIdOrSlug ||
      l.articleKey === lessonIdOrSlug ||
      l.href === lessonIdOrSlug,
  )
}

export function getAptitudeCurriculumSummary() {
  const publishedTopics = aptitudeTopics.filter((t) => t.published)
  const plannedTopics = aptitudeTopics.filter((t) => !t.published)
  const publishedLessons = aptitudeLessons.filter((l) => l.published)
  const totalEstimatedMinutes = publishedLessons.reduce(
    (sum, lesson) => sum + lesson.estimatedMinutes,
    0,
  )
  return {
    categoriesCount: aptitudeCategories.length,
    publishedTopicsCount: publishedTopics.length,
    plannedTopicsCount: plannedTopics.length,
    publishedLessonsCount: publishedLessons.length,
    totalEstimatedMinutes,
  }
}
