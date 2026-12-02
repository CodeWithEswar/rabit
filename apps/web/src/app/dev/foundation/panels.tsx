"use client"

import { copyText, downloadFile } from "@rabit/foundation/browser"
import { FilePicker } from "@rabit/foundation/file-picker"
import { fileText, type FileRules } from "@rabit/foundation/files"
import { notify, useConfirmation } from "@rabit/foundation/interactions"
import {
  Avatar,
  Badge,
  Button,
  Dialog,
  DisabledTooltip,
  HelpTooltip,
  IconButton,
  SettingsCard,
  SettingsCardContent,
  SettingsCardHeader,
  SettingsRow,
  Sheet,
  Surface,
  Tooltip,
  TruncatedTooltip,
} from "@rabit/ui"
import { Icon } from "@rabit/ui/icons"
import Link from "next/link"
import { useEffect, useRef, useState } from "react"
import { RabitIllustration } from "@/components/illustrations"
import {
  MfaEnrollmentFlow,
  type MfaEnrollmentFixture,
  type MfaEnrollmentStep,
} from "@/features/identity/components/identity-verification"
import { ThemeMcpFixtureShowcase } from "@/features/theme-studio/mcp/fixture-showcase"
import { playgroundHref } from "@/lib/design-system/playgrounds"
import "@/features/identity/identity.css"
import { CollectionPreview, TablePreview } from "./data-preview"
import { FormPreview } from "./form-preview"
import {
  resetPreferences,
  useStudioPreferences,
  type PreviewConfig,
  type StudioPanel,
} from "./studio-state"

const localFiles: FileRules = {
  extensions: [".txt", ".md", ".json"],
  mimeTypes: ["text/plain", "text/markdown", "application/json"],
  maxFiles: 4,
  maxFileBytes: 256 * 1024,
  maxBatchBytes: 512 * 1024,
}

function FilePreview() {
  const [files, setFiles] = useState<File[]>([])
  const [preview, setPreview] = useState<{ name: string; text: string }>()
  const [reading, setReading] = useState(false)
  const [progress, setProgress] = useState<number>()
  const controller = useRef<AbortController>(null)
  useEffect(() => () => controller.current?.abort(), [])

  async function read(file: File) {
    const request = new AbortController()
    controller.current = request
    setReading(true)
    setProgress(undefined)
    setPreview(undefined)
    try {
      const text = await fileText(file, request.signal, setProgress)
      if (!request.signal.aborted)
        setPreview({ name: file.name, text: text.slice(0, 20_000) })
    } catch {
      if (!request.signal.aborted)
        notify({
          id: "foundation-file",
          title: "The file could not be read",
          status: "error",
        })
    } finally {
      if (controller.current === request) setReading(false)
    }
  }
  return (
    <>
      <div className="foundation-panel-heading">
        <h2>Inspect local files</h2>
        <p>
          Select or drop up to four text, Markdown, or JSON files. Files stay in
          this browser.
        </p>
      </div>
      <FilePicker
        rules={localFiles}
        files={files}
        disabled={reading}
        onSelect={(next) => {
          setFiles(next)
          setPreview(undefined)
        }}
        description="256 KB per file · 512 KB total"
      />
      {!!files.length && (
        <div className="foundation-inline">
          <Button
            disabled={reading}
            variant="secondary"
            onClick={() => {
              const file = files[0]
              if (file) void read(file)
            }}
          >
            Read first file
          </Button>
          <Button
            variant="ghost"
            disabled={reading}
            onClick={() => {
              const file = files[0]
              if (file) downloadFile(file, file.name, file.type)
            }}
          >
            Download first file
          </Button>
        </div>
      )}
      {reading && (
        <div className="foundation-inline">
          <progress aria-label="Reading file" max={1} value={progress} />
          <Button variant="ghost" onClick={() => controller.current?.abort()}>
            Cancel read
          </Button>
        </div>
      )}
      {preview && (
        <section className="foundation-file-preview" aria-label={preview.name}>
          <h3>{preview.name}</h3>
          <pre tabIndex={0}>{preview.text || "Empty file"}</pre>
        </section>
      )}
    </>
  )
}

const studioMfaFixture: MfaEnrollmentFixture = {
  factorId: "00000000-0000-4000-8000-000000000001",
  friendlyName: "Fixture Authenticator",
  qrCode:
    "data:image/svg+xml;utf8,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 120 120'%3E%3Crect width='120' height='120' fill='%23ffffff'/%3E%3Crect x='12' y='12' width='32' height='32' fill='%2309090b'/%3E%3Crect x='18' y='18' width='20' height='20' fill='%23ffffff'/%3E%3Crect x='24' y='24' width='8' height='8' fill='%2309090b'/%3E%3Crect x='76' y='12' width='32' height='32' fill='%2309090b'/%3E%3Crect x='82' y='18' width='20' height='20' fill='%23ffffff'/%3E%3Crect x='88' y='24' width='8' height='8' fill='%2309090b'/%3E%3Crect x='12' y='76' width='32' height='32' fill='%2309090b'/%3E%3Crect x='18' y='82' width='20' height='20' fill='%23ffffff'/%3E%3Crect x='24' y='88' width='8' height='8' fill='%2309090b'/%3E%3Crect x='54' y='54' width='12' height='12' fill='%2309090b'/%3E%3Crect x='76' y='76' width='16' height='16' fill='%2309090b'/%3E%3C/svg%3E",
  secret: "TESTFIXTURENOTLIVE234567",
}

function FeedbackPreview() {
  const [sheet, setSheet] = useState(false)
  const [securityStep, setSecurityStep] = useState<MfaEnrollmentStep>("intro")
  const [securityDialogOpen, setSecurityDialogOpen] = useState(false)
  const confirmation = useConfirmation()
  return (
    <>
      <div className="foundation-panel-heading">
        <h2>Feedback and overlays</h2>
        <p>
          Test dialog focus, sheet dismissal, clipboard feedback, and typed
          confirmation.
        </p>
      </div>
      <div className="foundation-inline">
        <Dialog
          trigger={<Button variant="secondary">Open dialog</Button>}
          title="Layered dialog"
          description="Focus stays inside the active dialog until it closes."
        >
          <Dialog
            trigger={<Button variant="secondary">Open nested dialog</Button>}
            title="Nested dialog"
          >
            <p>Close this dialog to return to the previous layer.</p>
          </Dialog>
        </Dialog>
        <Button variant="secondary" onClick={() => setSheet(true)}>
          Open sheet
        </Button>
        <Sheet
          open={sheet}
          onOpenChange={setSheet}
          title="Feedback sheet"
          description="Escape and the close button dismiss this sheet."
        >
          <Button variant="secondary" onClick={() => setSheet(false)}>
            Done
          </Button>
        </Sheet>
        <Button
          variant="secondary"
          onClick={async () => {
            try {
              await copyText("Rabit Foundation")
              notify({
                id: "foundation-clipboard",
                status: "success",
                title: "Studio label copied",
              })
            } catch {
              notify({
                id: "foundation-clipboard",
                status: "error",
                title: "Clipboard unavailable",
              })
            }
          }}
        >
          Copy studio label
        </Button>
        <Button
          variant="ghost"
          onClick={async () => {
            if (
              await confirmation.confirm({
                title: "Reset Studio preferences?",
                description:
                  "This clears the table columns, density, and command history saved by Foundation Studio.",
                match: "RESET",
                destructive: true,
                confirmLabel: "Reset preferences",
              })
            ) {
              const persisted = resetPreferences()
              notify({
                id: "foundation-prefs",
                status: persisted ? "success" : "warning",
                title: persisted
                  ? "Studio preferences reset"
                  : "Studio preferences reset in this tab",
              })
            }
          }}
        >
          Reset Studio preferences
        </Button>
        <Tooltip content="Keyboard focus also opens this tooltip.">
          <Button variant="ghost">Tooltip example</Button>
        </Tooltip>
        <Tooltip
          label="Search Rabit"
          description="Jump across docs, themes, and commands."
          shortcutId="search"
          side="bottom"
        >
          <IconButton label="Search demo" variant="secondary">
            <Icon name="search" size={16} />
          </IconButton>
        </Tooltip>
        <Tooltip
          label="Knowledge Library"
          description="Collapsed sidebar destination preview."
          side="right"
        >
          <Button variant="outline" size="sm">
            Sidebar right tooltip
          </Button>
        </Tooltip>
        <DisabledTooltip
          disabled
          reason="No unsaved changes in demonstration fixture."
        >
          <Button variant="primary" size="sm" disabled>
            Disabled save
          </Button>
        </DisabledTooltip>
        <HelpTooltip
          title="Contextual field help"
          description="Tap or focus to open accessible contextual documentation on desktop and touch devices."
        />
      </div>
      <div style={{ maxInlineSize: "14rem" }}>
        <TruncatedTooltip text="Very long documentation or MCP client identifier truncated cleanly with overflow tooltip" />
      </div>
      <div className="foundation-panel-heading">
        <h3>Mandatory 2FA &amp; Security Dialog (Phase 15.3 Fixture)</h3>
        <p>
          Preview multi-step mandatory authenticator enrollment steps using
          non-live synthetic fixture data.
        </p>
      </div>
      <div className="foundation-inline">
        {(["intro", "qr", "verify", "recovery", "success"] as const).map(
          (stepOption) => (
            <Button
              key={stepOption}
              variant={securityStep === stepOption ? "primary" : "outline"}
              size="sm"
              onClick={() => setSecurityStep(stepOption)}
            >
              Step: {stepOption}
            </Button>
          ),
        )}
        <Button
          variant="secondary"
          size="sm"
          onClick={() => setSecurityDialogOpen(true)}
        >
          Open preview modal
        </Button>
      </div>
      <MfaEnrollmentFlow
        mode="inline"
        mandatory
        variant="mandatory"
        step={securityStep}
        onStepChange={setSecurityStep}
        fixtureEnrollment={studioMfaFixture}
        userContext={{
          displayName: "Ada Lovelace",
          email: "fixture@rabit.example",
        }}
        onSignOut={() => {
          notify({
            id: "studio-mfa-signout",
            status: "info",
            title: "Sign out triggered in fixture mode",
          })
        }}
        onCompleted={() => {
          notify({
            id: "studio-mfa-complete",
            status: "success",
            title: "Fixture enrollment preview completed",
          })
        }}
      />
      <MfaEnrollmentFlow
        mode="dialog"
        open={securityDialogOpen}
        onOpenChange={setSecurityDialogOpen}
        mandatory={false}
        variant="additional"
        step={securityStep}
        onStepChange={setSecurityStep}
        fixtureEnrollment={studioMfaFixture}
        onCompleted={() => setSecurityDialogOpen(false)}
      />
      <ThemeMcpFixtureShowcase />
      <RabitIllustration name="success" size="sm" decorative />
      {confirmation.dialog}
    </>
  )
}

function StoragePreview() {
  const preference = useStudioPreferences()
  return (
    <>
      <div className="foundation-panel-heading">
        <h2>Device preferences</h2>
        <p>Changes in another Rabit tab update this readout.</p>
      </div>
      <dl className="foundation-review">
        <div>
          <dt>Storage</dt>
          <dd>
            {preference.status === "saved"
              ? "Version 1 · saved data"
              : "Default values"}
          </dd>
        </div>
        <div>
          <dt>Density</dt>
          <dd>{preference.value.density}</dd>
        </div>
        <div>
          <dt>Collection layout</dt>
          <dd>{preference.value.view}</dd>
        </div>
        <div>
          <dt>Recent commands</dt>
          <dd>{preference.value.recent.length}</dd>
        </div>
      </dl>
      <Button
        variant="secondary"
        onClick={() =>
          downloadFile(
            JSON.stringify(preference.value, null, 2),
            "rabit-foundation-preferences.json",
            "application/json",
          )
        }
      >
        Download preferences
      </Button>
    </>
  )
}

function SurfacePreview({ config }: { config: PreviewConfig }) {
  const [copying, setCopying] = useState(false)
  async function copyConfiguration() {
    setCopying(true)
    try {
      await copyText(JSON.stringify(config, null, 2))
      notify({
        id: "foundation-surface",
        status: "success",
        title: "Preview settings copied",
      })
    } catch {
      notify({
        id: "foundation-surface",
        status: "error",
        title: "Clipboard unavailable",
      })
    } finally {
      setCopying(false)
    }
  }
  return (
    <>
      <div className="foundation-panel-heading">
        <h2>Surface and typography</h2>
        <p>
          The inspector changes this surface’s variant, density, radius, and
          typeface live.
        </p>
      </div>
      <div className="foundation-surface-grid">
        <Surface
          variant={config.variant}
          depth="subtle"
          className="foundation-surface-sample"
        >
          <div className="foundation-surface-heading">
            <Icon name="monitor" size={20} />
            <Badge>{config.variant}</Badge>
          </div>
          <h3>Theme-aware surface</h3>
          <p>
            Readability, geometry, and semantic color follow the active palette.
          </p>
          <code>const ready = true</code>
          <div className="foundation-inline">
            <Button
              size={config.actionSize}
              variant={
                config.actionState === "error" ? "destructive" : "primary"
              }
              disabled={config.actionState === "disabled"}
              loading={copying || config.actionState === "loading"}
              onClick={() => void copyConfiguration()}
            >
              Copy preview settings
            </Button>
          </div>
          {config.actionState === "error" && (
            <div className="foundation-field-error" role="status">
              Example error · Clipboard unavailable
            </div>
          )}
        </Surface>
        <Surface variant="inset" className="foundation-surface-sample">
          <h3>Semantic tokens</h3>
          <div className="foundation-tokens">
            {["background", "surface", "foreground", "primary", "ring"].map(
              (token) => (
                <span key={token}>
                  <i style={{ background: `var(--${token})` }} />
                  <code>{token}</code>
                </span>
              ),
            )}
          </div>
        </Surface>
      </div>
      <SettingsCard variant="profile">
        <SettingsCardHeader
          icon="user"
          title="Settings Card Fixture"
          description="Isolated Solid Bevel settings card and rows fixture."
          action={<Badge tone="note">Fixture</Badge>}
        />
        <SettingsCardContent>
          <SettingsRow
            icon={
              <Avatar
                seed={"f".repeat(64)}
                version={1}
                name="Demo User"
                size="sm"
                shape="rounded"
                decorative
              />
            }
            label="Profile identity"
            description="Deterministic geometric avatar fixture"
            value="@demo_fixture"
            disclosure
          />
          <SettingsRow
            destructive
            icon="alert"
            label="Destructive action fixture"
            description="Semantic destructive feedback styling"
            control={
              <Button size="sm" variant="destructive" disabled>
                Reset
              </Button>
            }
          />
        </SettingsCardContent>
      </SettingsCard>
    </>
  )
}

function Overview() {
  return (
    <div className="foundation-overview">
      <section className="foundation-overview-card">
        <div>
          <h2>Build with the same pieces</h2>
          <p>
            Inspect the components and contracts that power Rabit. Open a
            category to try the actual interaction.
          </p>
          <div className="foundation-inline">
            <Button asChild variant="secondary" size="sm">
              <Link href="/design-system" target="_top">
                Component reference
              </Link>
            </Button>
            <Button asChild variant="ghost" size="sm">
              <Link href="/settings/appearance" target="_top">
                Theme Studio
              </Link>
            </Button>
          </div>
        </div>
        <RabitIllustration name="documentation" size="sm" decorative />
      </section>
      <div className="foundation-overview-links">
        {[
          {
            title: "Rabit assets",
            href: playgroundHref("assets"),
            description: "Inspect original SVG illustrations and brand marks.",
          },
          {
            title: "Motion playground",
            href: playgroundHref("motion"),
            description: "Compare motion presets and reduced-motion behavior.",
          },
          {
            title: "Content playground",
            href: playgroundHref("content"),
            description: "Work with the shared Markdown and MDX components.",
          },
          {
            title: "Recovery preview",
            href: playgroundHref("recovery"),
            description: "Try error, offline, and permission states.",
          },
        ].map(({ title, href, description }) => (
          <Link key={href} href={href} target="_top">
            <strong>{title}</strong>
            <p>{description}</p>
            <Icon name="chevron" size={12} />
          </Link>
        ))}
      </div>
    </div>
  )
}

export function PreviewPanel({
  panel,
  config,
}: {
  panel: StudioPanel
  config: PreviewConfig
}) {
  return (
    <main className="foundation-preview-page" data-density={config.density}>
      {panel === "overview" && <Overview />}
      {panel === "surfaces" && <SurfacePreview config={config} />}
      {panel === "forms" && <FormPreview />}
      {panel === "tables" && <TablePreview config={config} />}
      {panel === "collections" && <CollectionPreview />}
      {panel === "files" && <FilePreview />}
      {panel === "feedback" && <FeedbackPreview />}
      {panel === "storage" && <StoragePreview />}
    </main>
  )
}
