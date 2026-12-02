import type { AptitudeTopic } from "@rabit/aptitude-engine"
import { Button } from "@rabit/ui"
import { Icon } from "@rabit/ui/icons"
import Link from "next/link"

export function AptitudeTopicList({
  topics,
}: {
  topics: readonly AptitudeTopic[]
}) {
  return (
    <ul className="rabit-apt-lesson-list">
      {topics.map((topic) => (
        <li key={topic.id} className="rabit-apt-lesson-row">
          <div className="rabit-apt-lesson-meta">
            <div>
              <strong>{topic.title}</strong>
              <p className="rabit-apt-meta">{topic.description}</p>
              {topic.published && (
                <p className="rabit-apt-meta">
                  {topic.lessonIds.length} lessons · {topic.formulaIds.length}{" "}
                  formulas
                </p>
              )}
            </div>
          </div>
          {topic.published && (
            <Button asChild size="sm" variant="secondary">
              <Link href={topic.href} aria-label={`Open ${topic.title}`}>
                Open topic <Icon name="arrow" size={16} />
              </Link>
            </Button>
          )}
        </li>
      ))}
    </ul>
  )
}
