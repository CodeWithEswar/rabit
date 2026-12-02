"use client"

import { Button, HelpTooltip, XpProgressBar } from "@rabit/ui"
import { Icon } from "@rabit/ui/icons"
import Link from "next/link"
import type { LearningDashboardPayload } from "../types"
import { LearningShell } from "./learning-shell"

export function SkillsTreeView({ data }: { data: LearningDashboardPayload }) {
  const { skills, skillGap, recommendations } = data

  return (
    <LearningShell
      title="Skill tree"
      breadcrumb={[
        { label: "Learning", href: "/learning" },
        { label: "Skill tree" },
      ]}
      roadmaps={data.roadmaps}
      dueRevisionsCount={data.revisions.dueCount + data.revisions.overdueCount}
    >
      <div className="rabit-ws-stack">
        <div className="rabit-ws-bevel">
          <div className="rabit-ws-bevel-inner">
            <div style={{ display: "flex", alignItems: "center", gap: "0.45rem" }}>
              <span className="rabit-ws-kicker">Skill taxonomy & evidence</span>
              <HelpTooltip
                title="Skill evidence"
                label="Transparent skill evidence"
                description="Topic completion and spaced revision evidence are reported separately rather than blended into an unverified mastery score. Assessment competency joins in Phase 21."
              />
            </div>
            <h1 className="rabit-ws-title">CS skill progression</h1>
            <p className="rabit-ws-subtitle">
              Track verified documentation completion and spaced revision evidence
              separately across foundational engineering skills.
            </p>
          </div>
        </div>

        <div className="rabit-learn-split">
          {skills.map((skill) => (
            <div key={skill.skillKey} className="rabit-ws-bevel">
              <div className="rabit-ws-bevel-inner rabit-ws-stack">
                <div className="rabit-ws-section-head">
                  <div>
                    <span className="rabit-ws-kicker">{skill.category}</span>
                    <h2 className="rabit-ws-section-title">{skill.name}</h2>
                  </div>
                  <span className="rabit-ws-pill">
                    {skill.completedTopics} / {skill.totalTopics} topics
                  </span>
                </div>
                <p className="rabit-ws-subtitle">{skill.description}</p>
                <XpProgressBar
                  size="sm"
                  currentXpIntoLevel={skill.completedTopics}
                  requiredXpForLevel={Math.max(1, skill.totalTopics)}
                  animated={false}
                />
                <div className="rabit-ws-pill-row">
                  <span className="rabit-ws-pill">
                    {skill.inProgressTopics} in progress
                  </span>
                  <span className="rabit-ws-pill">
                    {skill.revisionReviewCount} revision reviews
                  </span>
                  {skill.dueRevisionsCount > 0 && (
                    <span className="rabit-ws-pill">
                      {skill.dueRevisionsCount} due
                    </span>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Rule-Based Skill-Gap Analysis & Deterministic Recommendations */}
        <div className="rabit-learn-split">
          <div className="rabit-ws-bevel">
            <div className="rabit-ws-bevel-inner rabit-ws-stack">
              <div>
                <span className="rabit-ws-kicker">{skillGap.analysisLabel}</span>
                <h2 className="rabit-ws-section-title">Missing foundational prerequisites</h2>
              </div>
              {skillGap.missingFoundations.length === 0 ? (
                <p className="rabit-ws-subtitle">
                  No prerequisite bottlenecks detected for your target roadmap.
                </p>
              ) : (
                <div className="rabit-ws-list">
                  {skillGap.missingFoundations.map((item, idx) => (
                    <Link
                      key={`${item.articleKey}-${idx}`}
                      href={item.href}
                      className="rabit-ws-row-card"
                    >
                      <div className="rabit-ws-row-meta" style={{ flex: 1 }}>
                        <strong>{item.title}</strong>
                        <small>Unlocks: {item.blockingTopicTitle}</small>
                      </div>
                      <Icon name="arrow" size={16} />
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="rabit-ws-bevel">
            <div className="rabit-ws-bevel-inner rabit-ws-stack">
              <div>
                <span className="rabit-ws-kicker">Transparent next-topic ranking</span>
                <h2 className="rabit-ws-section-title">Recommended next steps</h2>
              </div>
              {recommendations.length === 0 ? (
                <p className="rabit-ws-subtitle">
                  Browse the Knowledge Library or add spaced revision items.
                </p>
              ) : (
                <div className="rabit-ws-list">
                  {recommendations.map((rec) => (
                    <Link
                      key={rec.articleKey}
                      href={rec.href}
                      className="rabit-ws-row-card"
                    >
                      <div className="rabit-ws-row-meta" style={{ flex: 1 }}>
                        <strong>{rec.title}</strong>
                        <small>{rec.reason}</small>
                      </div>
                      <Button size="sm" variant="outline">
                        Open
                      </Button>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </LearningShell>
  )
}
