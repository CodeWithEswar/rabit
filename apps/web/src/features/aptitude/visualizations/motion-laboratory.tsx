"use client"

import { Combobox, Stack } from "@rabit/ui"
import { useState } from "react"
import { MotionChartsExplorer } from "../components/motion-charts"
import { BoatStreamSimulator } from "../components/simulators/boat-stream-simulator"
import {
  MotionVisualization,
  RelativeSpeedExplorer,
} from "../components/simulators/constant-relative-simulator"
import { JourneySegmentExplorer } from "../components/simulators/journey-segment-explorer"
import {
  CircularTrackSimulator,
  RaceSimulator,
} from "../components/simulators/race-circular-simulator"
import { TrainCrossingSimulator } from "../components/simulators/train-crossing-simulator"

type LabModuleId =
  | "constant"
  | "relative"
  | "segments"
  | "trains"
  | "boats"
  | "races"
  | "circular"
  | "charts"

export function TimeSpeedDistanceLaboratory() {
  const [moduleId, setModuleId] = useState<LabModuleId>("trains")

  return (
    <Stack gap={16} data-testid="apt-motion-laboratory">
      <div className="rabit-apt-panel-head">
        <header className="rabit-apt-page-intro">
          <h1>Motion laboratory</h1>
          <p>Choose a simulator to explore how motion changes over time.</p>
        </header>
        <div className="rabit-apt-lab-picker">
          <Combobox
            label="Simulator"
            size="sm"
            value={moduleId}
            onValueChange={(v) => setModuleId(v as LabModuleId)}
            options={[
              { value: "trains", label: "Train Crossing Simulator" },
              { value: "relative", label: "Relative Motion & Pursuit" },
              { value: "boats", label: "Boats & Streams River" },
              { value: "races", label: "Linear Races & Head Starts" },
              { value: "circular", label: "Circular Track Modular Motion" },
              { value: "segments", label: "Average Speed Segment Editor" },
              { value: "constant", label: "Uniform Linear Motion" },
              { value: "charts", label: "Mathematical Graphs" },
            ]}
          />
        </div>
      </div>

      {moduleId === "constant" && <MotionVisualization scenarioId="constant-speed" />}
      {moduleId === "relative" && <RelativeSpeedExplorer />}
      {moduleId === "segments" && <JourneySegmentExplorer />}
      {moduleId === "trains" && <TrainCrossingSimulator preset="platform" />}
      {moduleId === "boats" && <BoatStreamSimulator />}
      {moduleId === "races" && <RaceSimulator />}
      {moduleId === "circular" && <CircularTrackSimulator />}
      {moduleId === "charts" && <MotionChartsExplorer />}
    </Stack>
  )
}
