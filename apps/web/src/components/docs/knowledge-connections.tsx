import { BevelFrame } from "@rabit/ui"
import { Icon } from "@rabit/ui/icons"
import Link from "next/link"
import type { DocumentLink } from "@/lib/docs/types"

/**
 * Compact article-level Knowledge Graph inspector displaying verified
 * prerequisites, current concept, and recommended next / related destinations.
 */
export function KnowledgeConnections({
  currentTitle,
  prerequisites,
  recommendedNext,
  related,
}: {
  currentTitle: string
  prerequisites: readonly DocumentLink[]
  recommendedNext: readonly DocumentLink[]
  related: readonly DocumentLink[]
}) {
  if (
    prerequisites.length === 0 &&
    recommendedNext.length === 0 &&
    related.length === 0
  ) {
    return null
  }

  return (
    <section
      className="docs-knowledge-graph"
      aria-labelledby="docs-knowledge-graph-title"
    >
      <div className="docs-kg-header">
        <h2 id="docs-knowledge-graph-title">Concept relationships</h2>
        <span className="docs-kg-caption">
          Prerequisite order is guidance, never a lock
        </span>
      </div>

      <BevelFrame depth="subtle" className="docs-kg-surface">
        <div className="docs-kg-lanes">
          {prerequisites.length > 0 && (
            <div className="docs-kg-lane">
              <span className="docs-kg-lane-label">Prerequisites</span>
              <ul>
                {prerequisites.map((item) => (
                  <li key={item.href}>
                    <Link href={item.href} className="docs-kg-node">
                      <Icon name="book" size={16} />
                      <span>{item.label}</span>
                      {item.difficulty && <small>{item.difficulty}</small>}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="docs-kg-lane docs-kg-lane-current">
            <span className="docs-kg-lane-label">Current concept</span>
            <div className="docs-kg-node docs-kg-node-active">
              <Icon name="code" size={16} />
              <span>{currentTitle}</span>
            </div>
          </div>

          {(recommendedNext.length > 0 || related.length > 0) && (
            <div className="docs-kg-lane">
              <span className="docs-kg-lane-label">
                {recommendedNext.length > 0 ? "Recommended next" : "Related"}
              </span>
              <ul>
                {(recommendedNext.length > 0
                  ? recommendedNext
                  : related.slice(0, 3)
                ).map((item) => (
                  <li key={item.href}>
                    <Link href={item.href} className="docs-kg-node">
                      <Icon name="arrow" size={16} />
                      <span>{item.label}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </BevelFrame>
    </section>
  )
}
