"use client"

import {
  CodeBlock,
  ContentArticle,
  Mermaid,
  StaticTechnicalTable,
} from "@rabit/content"
import {
  Alert,
  Badge,
  Button,
  Card,
  CardContent,
  Checkbox,
  Dialog,
  Input,
  Popover,
  SelectField,
  Switch,
  Tabs,
  TabsList,
  TabsTrigger,
  TabsContent,
} from "@rabit/ui"
import { Icon } from "@rabit/ui/icons"
import { useEffect, useState } from "react"
import { RabitBrand, RabitWordmark } from "@/components/brand"
import { RabitHead } from "@/components/landing/mascot"
import { ParticleCanvas } from "@/components/landing/particle-story/stage"
import { FeedbackState } from "@/components/feedback/feedback-state"
import { StatusScene } from "@/components/feedback/status-scene"
import { particleAssets } from "@/lib/assets"
import { validateTheme } from "@/lib/theme/schema"
import { useThemeStudio } from "@/lib/theme/store"
import { previewReady, previewUpdate } from "./preview"

const algorithm = [
  "function search(values: number[], target: number) {",
  "  let low = 0; // lower bound",
  "  let high = values.length - 1;",
  "  while (low <= high) {",
  "    const mid = (low + high) >>> 1;",
  "    if (values[mid] === target) return mid;",
  "    if (values[mid] < target) low = mid + 1;",
  "    else high = mid - 1;",
  "  }",
  "  return -1;",
  "}",
].join("\n")

function ParticleSample() {
  const [formed, setFormed] = useState(false)
  return (
    <section
      className="studio-sample-particles"
      aria-label="Particle artwork"
      data-formed={formed}
    >
      <ParticleCanvas
        assets={particleAssets}
        onFrame={(sample) => setFormed(sample.ready && sample.titleFormed)}
      />
      {!formed && <RabitWordmark decorative />}
    </section>
  )
}

export function ThemePreviewPage() {
  const [guided, setGuided] = useState(true)
  const [level, setLevel] = useState("beginner")
  const [showParticles, setShowParticles] = useState(false)
  useEffect(() => {
    if (window.parent === window) return
    function receive(event: MessageEvent) {
      if (
        event.origin !== location.origin ||
        event.source !== window.parent ||
        event.data?.type !== previewUpdate
      )
        return
      const result = validateTheme(event.data.theme)
      if (result.success) {
        useThemeStudio.getState().preview(result.data)
        setShowParticles(event.data.showParticles === true)
      }
    }
    window.addEventListener("message", receive)
    window.parent.postMessage(previewReady, location.origin)
    return () => {
      window.removeEventListener("message", receive)
      useThemeStudio.getState().preview(null)
    }
  }, [])
  return (
    <div className="studio-sample">
      <header className="studio-sample-header">
        <RabitBrand decorative />
        <nav aria-label="Example navigation">
          <span>Library</span>
          <Badge>Preview</Badge>
        </nav>
      </header>
      <div className="studio-sample-shell">
        <aside className="studio-sample-nav">
          <strong>Algorithms</strong>
          <a href="#binary-search" aria-current="page">
            <Icon name="book" size={16} /> Binary search
          </a>
          <a href="#examples">
            <Icon name="code" size={16} /> Examples
          </a>
        </aside>
        <main className="studio-sample-main">
          {showParticles && <ParticleSample />}
          <section className="studio-sample-hero" id="binary-search">
            <div>
              <span className="studio-sample-eyebrow">Algorithms / Search</span>
              <h1>Binary Search</h1>
              <p>
                Find a value in a sorted collection by narrowing the search to
                one half at a time.
              </p>
            </div>
            <RabitHead size={88} />
          </section>
          <ContentArticle>
            <Alert title="Important concept">
              Binary search works on sorted data.
            </Alert>
            <CodeBlock
              code={algorithm}
              language="typescript"
              filename="search.ts"
            />
          </ContentArticle>
          <section id="examples">
            <Tabs defaultValue="diagram">
              <TabsList aria-label="Preview examples">
                <TabsTrigger value="diagram">Diagram</TabsTrigger>
                <TabsTrigger value="table">Table</TabsTrigger>
              </TabsList>
              <TabsContent value="diagram">
                <Mermaid
                  restricted
                  title="Search steps"
                  source={
                    "flowchart LR\n A[Sorted array] --> B{Compare midpoint}\n B --> C[Search one half]"
                  }
                />
              </TabsContent>
              <TabsContent value="table">
                <StaticTechnicalTable title="Search complexity">
                  <thead>
                    <tr>
                      <th>Operation</th>
                      <th>Time</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td>Best case</td>
                      <td>O(1)</td>
                    </tr>
                    <tr>
                      <td>Worst case</td>
                      <td>O(log n)</td>
                    </tr>
                  </tbody>
                </StaticTechnicalTable>
              </TabsContent>
            </Tabs>
          </section>
          <Card>
            <CardContent className="studio-sample-controls">
              <h2>Reading preferences</h2>
              <Input
                aria-label="Search example notes"
                placeholder="Search notes"
              />
              <SelectField
                label="Example difficulty"
                value={level}
                onValueChange={setLevel}
                options={[
                  { value: "beginner", label: "Beginner" },
                  { value: "advanced", label: "Advanced" },
                ]}
              />
              <label>
                <Switch checked={guided} onCheckedChange={setGuided} /> Guided
                reading
              </label>
              <label>
                <Checkbox defaultChecked /> Include examples
              </label>
              <div className="studio-inline-actions">
                <Dialog
                  title="Continue learning"
                  trigger={<Button size="sm">Continue learning</Button>}
                >
                  <p className="studio-dialog-body">
                    This dialog previews Rabit’s shared controls and surfaces.
                  </p>
                </Dialog>
                <Popover
                  trigger={
                    <Button size="sm" variant="secondary">
                      Reading tip
                    </Button>
                  }
                >
                  <p>Always confirm the collection is sorted.</p>
                </Popover>
              </div>
            </CardContent>
          </Card>
          <FeedbackState
            status
            illustration="404"
            title="Example page unavailable"
            description="Try another example in the sidebar."
            artwork={<StatusScene name="404" animate />}
            code="404"
          />
        </main>
      </div>
    </div>
  )
}
