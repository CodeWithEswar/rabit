export { UnitConverter } from "@/features/aptitude/components/unit-converter"
export {
  FormulaCard,
  FormulaDerivation,
  FormulaExplorer,
} from "@/features/aptitude/components/formula-explorer"
export { MotionChartsExplorer } from "@/features/aptitude/components/motion-charts"
export {
  MotionVisualization,
  RelativeSpeedExplorer,
} from "@/features/aptitude/components/simulators/constant-relative-simulator"
export { JourneySegmentExplorer } from "@/features/aptitude/components/simulators/journey-segment-explorer"
export { TrainCrossingSimulator } from "@/features/aptitude/components/simulators/train-crossing-simulator"
export { BoatStreamSimulator } from "@/features/aptitude/components/simulators/boat-stream-simulator"
export {
  CircularTrackSimulator,
  RaceSimulator,
} from "@/features/aptitude/components/simulators/race-circular-simulator"
export {
  AptitudeTopicHero,
  CommonMistake,
  KnowledgeCheck,
  LearningObjectives,
  PracticeLink,
  ShortcutTechnique,
  WorkedExample,
} from "@/features/aptitude/components/pedagogical-blocks"

import {
  AptitudeTopicHero,
  CommonMistake,
  KnowledgeCheck,
  LearningObjectives,
  PracticeLink,
  ShortcutTechnique,
  WorkedExample,
} from "@/features/aptitude/components/pedagogical-blocks"
import {
  FormulaCard,
  FormulaDerivation,
  FormulaExplorer,
} from "@/features/aptitude/components/formula-explorer"
import { MotionChartsExplorer } from "@/features/aptitude/components/motion-charts"
import { BoatStreamSimulator } from "@/features/aptitude/components/simulators/boat-stream-simulator"
import {
  MotionVisualization,
  RelativeSpeedExplorer,
} from "@/features/aptitude/components/simulators/constant-relative-simulator"
import { JourneySegmentExplorer } from "@/features/aptitude/components/simulators/journey-segment-explorer"
import {
  CircularTrackSimulator,
  RaceSimulator,
} from "@/features/aptitude/components/simulators/race-circular-simulator"
import { TrainCrossingSimulator } from "@/features/aptitude/components/simulators/train-crossing-simulator"
import { UnitConverter } from "@/features/aptitude/components/unit-converter"

export const aptitudeMdxComponents = {
  AptitudeTopicHero,
  LearningObjectives,
  FormulaCard,
  FormulaDerivation,
  FormulaExplorer,
  UnitConverter,
  MotionVisualization,
  RelativeSpeedExplorer,
  JourneySegmentExplorer,
  TrainCrossingSimulator,
  BoatStreamSimulator,
  RaceSimulator,
  CircularTrackSimulator,
  MotionChartsExplorer,
  WorkedExample,
  ShortcutTechnique,
  CommonMistake,
  KnowledgeCheck,
  PracticeLink,
} as const
