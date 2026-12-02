"use client"

import {
  Button,
  DropdownMenu,
  IconButton,
  Tooltip,
  toast,
  type MenuAction,
} from "@rabit/ui"
import { copyText } from "@rabit/foundation/browser"
import { Icon } from "@rabit/ui/icons"
import { useCallback, useMemo, useSyncExternalStore } from "react"
import { useRegisterContextualCommands } from "@/features/search/context"

const subscribe = () => () => {}
const canShare = () => typeof navigator.share === "function"

async function copy(value: string, label: string) {
  try {
    await copyText(value)
    toast.success(label)
  } catch {
    toast.error("Clipboard unavailable")
  }
}

export function DocsPrimaryActions({ title }: { title: string }) {
  const share = useSyncExternalStore(subscribe, canShare, () => false)
  const articleUrl = useCallback(() => {
    const url = new URL(window.location.href)
    url.hash = ""
    url.search = ""
    return url.href
  }, [])

  const handleShare = useCallback(async () => {
    try {
      await navigator.share({ title, url: articleUrl() })
    } catch (error) {
      if (!(error instanceof DOMException && error.name === "AbortError")) {
        toast.error("Could not share the article")
      }
    }
  }, [articleUrl, title])

  const mobileActions: MenuAction[] = useMemo(() => {
    const items: MenuAction[] = [
      {
        id: "docs-print",
        label: "Print article",
        icon: <Icon name="book" size={16} />,
        onSelect: () => window.print(),
      },
    ]
    if (share) {
      items.push({
        id: "docs-share",
        label: "Share article",
        icon: <Icon name="share" size={16} />,
        onSelect: () => void handleShare(),
      })
    }
    return items
  }, [handleShare, share])

  useRegisterContextualCommands("docs-article-actions", [
    {
      id: "ctx:docs:copy-link",
      kind: "command",
      domain: "commands",
      title: `Copy link to "${title}"`,
      subtitle: "Current documentation article",
      breadcrumb: "This Article / Share",
      category: "Current page",
      icon: "copy",
      score: 36,
      sourceWeight: 30,
      keywords: ["copy", "link", "article", "share"],
      preview: {
        summary: `Copies canonical link to "${title}" to your clipboard.`,
        commandGroup: "Documentation",
      },
      run: () => void copy(articleUrl(), "Article link copied"),
    },
    {
      id: "ctx:docs:print",
      kind: "command",
      domain: "commands",
      title: `Print "${title}"`,
      subtitle: "Open print dialog for current article",
      breadcrumb: "This Article / Export",
      category: "Current page",
      icon: "book",
      score: 30,
      sourceWeight: 26,
      keywords: ["print", "pdf", "export", "article"],
      preview: {
        summary: `Opens print preview formatted for reading "${title}".`,
        commandGroup: "Documentation",
      },
      run: () => window.print(),
    },
  ])
  return (
    <div className="docs-actions" aria-label="Article actions" role="group">
      <Tooltip
        label="Copy article link"
        description="Copy canonical URL to clipboard"
        side="bottom"
      >
        <Button
          variant="outline"
          size="sm"
          leading={<Icon name="copy" size={16} />}
          onClick={() => {
            void copy(articleUrl(), "Article link copied")
          }}
        >
          Copy link
        </Button>
      </Tooltip>
      <Tooltip
        label="Print article"
        description="Format article for print or PDF"
        side="bottom"
      >
        <Button
          variant="ghost"
          size="sm"
          className="docs-action-desktop"
          aria-label="Print article"
          onClick={() => window.print()}
        >
          <span>
            Print<span className="docs-action-label-detail"> article</span>
          </span>
        </Button>
      </Tooltip>
      {share && (
        <Tooltip label="Share article" side="bottom">
          <Button
            variant="ghost"
            size="sm"
            className="docs-action-desktop"
            leading={<Icon name="share" size={16} />}
            onClick={() => void handleShare()}
          >
            Share
          </Button>
        </Tooltip>
      )}
      <div className="docs-action-mobile-menu">
        <DropdownMenu
          align="end"
          header="Article options"
          actions={mobileActions}
          trigger={
            <IconButton label="More article actions" tooltip={false}>
              <Icon name="more-vertical" size={16} />
            </IconButton>
          }
        />
      </div>
    </div>
  )
}

export function CopyMarkdown({ source }: { source: string }) {
  useRegisterContextualCommands("docs-article-markdown", [
    {
      id: "ctx:docs:copy-markdown",
      kind: "command",
      domain: "commands",
      title: "Copy article Markdown source",
      subtitle: "Copy raw MDX/Markdown of this article",
      breadcrumb: "This Article / Markdown",
      category: "Current page",
      icon: "code",
      score: 34,
      sourceWeight: 28,
      keywords: ["copy", "markdown", "mdx", "source"],
      preview: {
        summary: "Copies the published Markdown body of the current article.",
        commandGroup: "Documentation",
      },
      run: () => void copy(source, "Markdown copied"),
    },
  ])

  return (
    <Tooltip
      label="Copy Markdown"
      description="Copy raw Markdown source for this page"
      side="top"
    >
      <Button
        size="sm"
        variant="ghost"
        leading={<Icon name="copy" size={16} />}
        onClick={() => {
          void copy(source, "Markdown copied")
        }}
      >
        Copy Markdown
      </Button>
    </Tooltip>
  )
}
