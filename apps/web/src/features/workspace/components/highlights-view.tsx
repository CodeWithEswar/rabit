"use client"

import { Button, Input, SelectField, toast } from "@rabit/ui"
import {
  highlightCategoryKeys,
  highlightCategoryMeta,
  type ArticleHighlightRecord,
  type HighlightCategoryKey,
  type NotebookRecord,
} from "@rabit/workspace"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useMemo, useState } from "react"
import { EmptyState } from "@/components/feedback"
import { WorkspaceShell } from "./workspace-shell"

export function HighlightsView({
  initialHighlights,
  articleTitles,
  notebooks,
}: {
  initialHighlights: ArticleHighlightRecord[]
  articleTitles: Record<string, { title: string; href: string; subjectKey: string }>
  notebooks: NotebookRecord[]
}) {
  const router = useRouter()
  const [highlights, setHighlights] = useState(initialHighlights)
  const [query, setQuery] = useState("")
  const [category, setCategory] = useState<string>("all")
  const [editingId, setEditingId] = useState<string | null>(null)
  const [annotationDraft, setAnnotationDraft] = useState("")

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return highlights.filter((h) => {
      if (category !== "all" && h.categoryKey !== category) return false
      if (q) {
        return (
          h.selectedText.toLowerCase().includes(q) ||
          h.annotation.toLowerCase().includes(q) ||
          h.articleKey.toLowerCase().includes(q)
        )
      }
      return true
    })
  }, [category, highlights, query])

  return (
    <WorkspaceShell
      title="Highlights"
      breadcrumb={[
        { label: "Workspace", href: "/workspace" },
        { label: "Highlights" },
      ]}
      notebooks={notebooks}
    >
      <div className="rabit-ws-stack">
        <div className="rabit-ws-bevel">
          <div className="rabit-ws-bevel-inner rabit-ws-stack">
            <h1 className="rabit-ws-title">
              Article highlights ({filtered.length})
            </h1>
            <div className="rabit-ws-pill-row">
              <Input
                style={{ flex: "1 1 220px" }}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search highlighted quotes or annotations..."
              />
              <SelectField
                label="Filter highlight category"
                value={category}
                onValueChange={setCategory}
                options={[
                  { value: "all", label: "All categories" },
                  ...highlightCategoryKeys.map((key) => ({
                    value: key,
                    label: highlightCategoryMeta[key].label,
                  })),
                ]}
              />
            </div>
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="rabit-ws-bevel">
            <div className="rabit-ws-bevel-inner">
              <EmptyState
                layout="compact"
                illustration="no-notes"
                title="No highlights yet"
                description="Select any text inside a documentation article to create semantic highlights and margin annotations."
                action={{ label: "Browse library", href: "/docs" }}
              />
            </div>
          </div>
        ) : (
          filtered.map((hl) => {
            const art = articleTitles[hl.articleKey]
            const targetHref = art
              ? hl.headingKey
                ? `${art.href}#${hl.headingKey}`
                : art.href
              : "/docs"
            return (
              <div key={hl.id} className="rabit-ws-bevel">
                <div className="rabit-ws-bevel-inner rabit-ws-stack">
                  <div className="rabit-ws-hero">
                    <span className="rabit-ws-pill">
                      {highlightCategoryMeta[hl.categoryKey].symbol}{" "}
                      {highlightCategoryMeta[hl.categoryKey].label} ·{" "}
                      {art?.title ?? hl.articleKey}
                    </span>
                    <div className="rabit-ws-pill-row">
                      <Link href={targetHref} className="rabit-ws-pill">
                        Open article
                      </Link>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={async () => {
                          const res = await fetch("/api/workspace/notes", {
                            method: "POST",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({
                              title: `${art?.title ?? "Highlight"} — Reflection`,
                              bodyMarkdown: `> "${hl.selectedText}"\n\n${hl.annotation ? `Annotation: ${hl.annotation}\n\n` : ""}[[article:${hl.articleKey}]]\n`,
                              linkedArticleKey: hl.articleKey,
                            }),
                          })
                          if (res.ok) {
                            const json = (await res.json()) as {
                              note: { id: string }
                            }
                            router.push(`/workspace/notes/${json.note.id}`)
                          }
                        }}
                      >
                        Create note
                      </Button>
                    </div>
                  </div>
                  <blockquote style={{ margin: 0, paddingLeft: "0.75rem", borderLeft: "2px solid currentColor" }}>
                    “{hl.selectedText}”
                  </blockquote>
                  {editingId === hl.id ? (
                    <div className="rabit-ws-pill-row">
                      <Input
                        style={{ flex: 1 }}
                        value={annotationDraft}
                        onChange={(e) => setAnnotationDraft(e.target.value)}
                      />
                      <Button
                        size="sm"
                        variant="primary"
                        onClick={async () => {
                          const res = await fetch(
                            `/api/workspace/highlights/${hl.id}`,
                            {
                              method: "PATCH",
                              headers: { "Content-Type": "application/json" },
                              body: JSON.stringify({
                                annotation: annotationDraft,
                              }),
                            },
                          )
                          if (res.ok) {
                            const json = (await res.json()) as {
                              highlight: ArticleHighlightRecord
                            }
                            setHighlights((prev) =>
                              prev.map((item) =>
                                item.id === hl.id ? json.highlight : item,
                              ),
                            )
                            setEditingId(null)
                            toast.success("Annotation updated")
                          }
                        }}
                      >
                        Save
                      </Button>
                    </div>
                  ) : (
                    <p className="rabit-ws-subtitle">
                      {hl.annotation || "No annotation added yet."}
                    </p>
                  )}

                  <div className="rabit-ws-pill-row">
                    <SelectField
                      label="Highlight category"
                      size="sm"
                      value={hl.categoryKey}
                      onValueChange={async (val) => {
                        const categoryKey = val as HighlightCategoryKey
                        const res = await fetch(
                          `/api/workspace/highlights/${hl.id}`,
                          {
                            method: "PATCH",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({ categoryKey }),
                          },
                        )
                        if (res.ok) {
                          setHighlights((prev) =>
                            prev.map((item) =>
                              item.id === hl.id
                                ? { ...item, categoryKey }
                                : item,
                            ),
                          )
                        }
                      }}
                      options={highlightCategoryKeys.map((k) => ({
                        value: k,
                        label: highlightCategoryMeta[k].label,
                      }))}
                    />
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => {
                        setEditingId(hl.id)
                        setAnnotationDraft(hl.annotation)
                      }}
                    >
                      Edit annotation
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={async () => {
                        const res = await fetch(
                          `/api/workspace/highlights/${hl.id}`,
                          { method: "DELETE" },
                        )
                        if (res.ok) {
                          setHighlights((prev) =>
                            prev.filter((item) => item.id !== hl.id),
                          )
                          toast.success("Highlight deleted")
                        }
                      }}
                    >
                      Delete
                    </Button>
                  </div>
                </div>
              </div>
            )
          })
        )}
      </div>
    </WorkspaceShell>
  )
}
