"use client"

import { CodeBlock } from "@rabit/content"
import {
  mcpClientCatalog,
  type McpClientGuide,
  type McpClientId,
} from "@rabit/mcp-core/contracts"
import { Accordion, Badge, Button, Callout, CopyButton } from "@rabit/ui"
import { Icon } from "@rabit/ui/icons"
import Link from "next/link"
import { RabitIllustration } from "@/components/illustrations"
import { buildClientConfigSnippets } from "../contracts"
import {
  EndpointDisplay,
  McpClientBadge,
  McpConsoleLayout,
  McpResponsiveAction,
  McpSection,
  McpSectionHeader,
} from "./mcp-console-layout"
import "@rabit/content/styles.css"

const samplePrompts = [
  {
    prompt: "Find prerequisite concepts before studying Prefix Sum and Difference Array.",
    outcome:
      "Calls get_prerequisites and search_docs to map out your study order from Rabit's published knowledge graph.",
  },
  {
    prompt:
      "Compare Quick Sort three-way partition against Dutch National Flag with complexity bounds.",
    outcome:
      "Uses compare_algorithms and get_complexity from Rabit's deterministic engine.",
  },
  {
    prompt:
      "Check my active Theme Studio palette contrast ratios and suggest accessibility fixes.",
    outcome:
      "Runs check_theme_contrast and suggest_accessibility_fixes without committing changes until you approve.",
  },
  {
    prompt:
      "Show my Array Algorithms roadmap progress and recommend the next topic to study.",
    outcome:
      "Reads get_roadmap_progress and get_next_topic scoped cleanly to your OAuth 2.1 grant.",
  },
] as const

function ClientCardBadgeRow({ client }: { client: McpClientGuide }) {
  const locallyVerified = client.verificationStatus === "verified_local_stdio"
  const features = [
    client.supports.tools && "Tools",
    client.supports.resources && "Resources",
    client.supports.prompts && "Prompts",
  ].filter(Boolean)

  return { locallyVerified, features }
}

export function ClientSetupPanel({
  authenticated,
  endpoint,
  isLocalDevelopment,
}: {
  authenticated: boolean
  endpoint: string | null
  isLocalDevelopment: boolean
}) {
  return (
    <McpConsoleLayout
      section="setup"
      title="Client integration guides"
      shortTitle="Client guides"
      description="Which AI tool do you use? Pick an assistant or editor to open its dedicated setup page."
      breadcrumb={
        authenticated
          ? [
              { label: "MCP Console", href: "/settings/mcp" },
              { label: "Setup" },
            ]
          : [{ label: "MCP Setup" }]
      }
      authenticated={authenticated}
      actions={
        authenticated ? (
          <McpResponsiveAction
            href="/settings/mcp/connections"
            icon="share"
            label="View connections"
            variant="outline"
          />
        ) : (
          <McpResponsiveAction
            href="/auth?next=%2Fsettings%2Fmcp"
            icon="login"
            label="Sign in to manage grants"
            variant="primary"
          />
        )
      }
    >
      <McpSection className="mcp-setup-endpoint">
        <McpSectionHeader
          className="mcp-setup-endpoint-heading"
          leading={
            <RabitIllustration
              name="documentation"
              size="sm"
              className="mcp-setup-endpoint-art"
              decorative
            />
          }
          title="MCP endpoint"
        />
        <EndpointDisplay
          endpoint={endpoint}
          isLocalDevelopment={isLocalDevelopment}
        />
      </McpSection>

      <McpSection>
        <McpSectionHeader
          title="Which AI tool do you use?"
          description="Open any client page for copy-ready CLI commands, connector URLs, JSON snippets, and live prompt examples."
        />
        <div className="mcp-setup-client-grid">
          {mcpClientCatalog.map((client) => {
            const { locallyVerified } = ClientCardBadgeRow({ client })
            return (
              <Link
                key={client.id}
                href={`/settings/mcp/setup/${client.id}`}
                className="mcp-setup-client-card"
                data-client={client.id}
              >
                <div className="mcp-setup-client-card-aura" aria-hidden="true" />
                <div className="mcp-setup-client-card-head">
                  <div className="mcp-client-identity">
                    <McpClientBadge client={client.id} />
                    <div className="mcp-client-identity-copy">
                      <span className="mcp-setup-client-card-title">
                        {client.name}
                      </span>
                      <span className="mcp-setup-client-card-category">
                        {client.category}
                      </span>
                    </div>
                  </div>
                  <Icon name="arrow" size={16} />
                </div>
                <p className="mcp-setup-client-card-summary">{client.summary}</p>
                <div className="mcp-setup-client-card-meta">
                  <Badge tone={locallyVerified ? "success" : "information"}>
                    {locallyVerified
                      ? "Local STDIO verified"
                      : "OAuth 2.1 HTTP"}
                  </Badge>
                  <Badge tone="note">
                    {client.recommendedTransport === "streamable-http"
                      ? "Streamable HTTP"
                      : "STDIO"}
                  </Badge>
                </div>
              </Link>
            )
          })}
        </div>
      </McpSection>
    </McpConsoleLayout>
  )
}

export function ClientSetupDetailPanel({
  client,
  authenticated,
  endpoint,
  isLocalDevelopment,
}: {
  client: McpClientGuide
  authenticated: boolean
  endpoint: string | null
  isLocalDevelopment: boolean
}) {
  const snippets = buildClientConfigSnippets(
    client.id as McpClientId,
    endpoint,
  )
  const { locallyVerified, features } = ClientCardBadgeRow({ client })
  const currentIndex = mcpClientCatalog.findIndex((c) => c.id === client.id)
  const prevClient =
    currentIndex > 0 ? mcpClientCatalog[currentIndex - 1] : null
  const nextClient =
    currentIndex >= 0 && currentIndex < mcpClientCatalog.length - 1
      ? mcpClientCatalog[currentIndex + 1]
      : null

  return (
    <McpConsoleLayout
      section="setup"
      title={client.name}
      description={client.category}
      breadcrumb={
        authenticated
          ? [
              { label: "MCP Console", href: "/settings/mcp" },
              { label: "Setup", href: "/settings/mcp/setup" },
              { label: client.name },
            ]
          : [
              { label: "Setup", href: "/settings/mcp/setup" },
              { label: client.name },
            ]
      }
      authenticated={authenticated}
      actions={
        <McpResponsiveAction
          href="/settings/mcp/setup"
          icon="arrow-left"
          label="All guides"
          variant="outline"
        />
      }
    >
      <McpSection
        className="mcp-setup-hero-frame"
        innerClassName="mcp-setup-hero"
        data-client={client.id}
        depth="medium"
      >
        <div
          className="mcp-setup-hero-aura"
          data-client={client.id}
          aria-hidden="true"
        >
          <div className="mcp-setup-hero-aura-glow" />
          <div className="mcp-setup-hero-aura-mark">
            <McpClientBadge client={client.id} size="lg" />
          </div>
        </div>

        <div className="mcp-setup-hero-center">
          <div className="mcp-setup-hero-icon" data-client={client.id}>
            <McpClientBadge client={client.id} size="lg" />
          </div>
          <h2 className="mcp-setup-hero-heading">{client.name}</h2>
          <p className="mcp-setup-hero-category">{client.category}</p>
          <div className="mcp-setup-hero-badges">
            <Badge tone={locallyVerified ? "success" : "information"}>
              {locallyVerified
                ? "Local STDIO verified"
                : "Documented OAuth 2.1"}
            </Badge>
            <Badge tone="note">
              {client.recommendedTransport === "streamable-http"
                ? "Streamable HTTP"
                : "STDIO"}
            </Badge>
          </div>
          <p className="mcp-setup-hero-summary">{client.summary}</p>
        </div>

        <dl className="mcp-setup-facts">
          <div className="mcp-meta-cell">
            <dt className="mcp-meta-label">Transport</dt>
            <dd>
              {client.recommendedTransport === "streamable-http"
                ? "Streamable HTTP"
                : "STDIO"}
            </dd>
          </div>
          <div className="mcp-meta-cell">
            <dt className="mcp-meta-label">Capabilities</dt>
            <dd>{features.join(" · ")}</dd>
          </div>
          <div className="mcp-meta-cell">
            <dt className="mcp-meta-label">Authorization</dt>
            <dd>
              {client.oauthSupport === "oauth2_pkce"
                ? "OAuth 2.1 + PKCE (S256)"
                : "Public local STDIO docs"}
            </dd>
          </div>
        </dl>
      </McpSection>

      <McpSection>
        <div className="mcp-step-header">
          <span className="mcp-setup-step-badge" aria-hidden="true">
            1
          </span>
          <div className="mcp-step-header-copy">
            <h2>Add it to {client.name}</h2>
            <p>
              {snippets.cliCommand
                ? "Copy the command or connector URL below to link your Rabit account."
                : "Copy the connector address or configuration file into your client."}
            </p>
          </div>
        </div>

        {snippets.cliCommand && (
          <div className="mcp-quickstart-block">
            <div className="mcp-quickstart-label">{snippets.cliLabel}</div>
            <div className="mcp-endpoint-box">
              <div className="mcp-endpoint-scroll" tabIndex={0}>
                <code className="mcp-endpoint-url">{snippets.cliCommand}</code>
              </div>
              <CopyButton
                value={snippets.cliCommand}
                label={`Copy ${client.name} command`}
              />
            </div>
            {snippets.cliHint && (
              <p className="mcp-quickstart-hint">{snippets.cliHint}</p>
            )}
          </div>
        )}

        <div className="mcp-quickstart-block">
          <div className="mcp-quickstart-label">
            {snippets.appAction ? snippets.remoteLabel : "Server connector address"}
          </div>
          <div className="mcp-endpoint-box">
            <div className="mcp-endpoint-scroll" tabIndex={0}>
              <code className="mcp-endpoint-url">{snippets.connectorUrl}</code>
            </div>
            <CopyButton
              value={snippets.connectorUrl}
              label={`Copy ${client.name} MCP address`}
            />
          </div>
          {isLocalDevelopment && (
            <p className="mcp-quickstart-hint">
              Local development URL shown — set `NEXT_PUBLIC_MCP_URL` to a public
              HTTPS origin for remote cloud clients.
            </p>
          )}
          {snippets.appAction && (
            <div className="mcp-quickstart-actions">
              <Button asChild size="sm" variant="outline">
                <a
                  href={snippets.appAction.href}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <span>{snippets.appAction.label}</span>
                  <Icon name="arrow" size={16} />
                </a>
              </Button>
            </div>
          )}
        </div>

        {(snippets.remoteHttpSnippet !== snippets.connectorUrl ||
          snippets.stdioSnippet) && (
          <div className="mcp-setup-examples">
            {snippets.remoteHttpSnippet &&
              snippets.remoteHttpSnippet !== snippets.connectorUrl && (
                <CodeBlock
                  language="json"
                  filename={snippets.remoteLabel}
                  code={snippets.remoteHttpSnippet}
                  meta="wrap"
                />
              )}
            {snippets.stdioSnippet && (
              <CodeBlock
                language="json"
                filename={snippets.stdioLabel}
                code={snippets.stdioSnippet}
                meta="wrap"
              />
            )}
          </div>
        )}
      </McpSection>

      <McpSection>
        <div className="mcp-step-header">
          <span className="mcp-setup-step-badge" aria-hidden="true">
            2
          </span>
          <div className="mcp-step-header-copy">
            <h2>Authorize & ask your AI</h2>
            <p>
              The first time a tool runs, Rabit opens browser consent for Google
              sign-in and TOTP verification so only your approved scopes are
              shared.
            </p>
          </div>
        </div>

        <div className="mcp-setup-columns">
          <div className="mcp-setup-instructions">
            <div className="mcp-setup-subpanel">
              <h4>Setup checklist</h4>
              <ol className="mcp-setup-steps" role="list">
                {client.steps.map((step, index) => (
                  <li key={step}>
                    <span className="mcp-setup-step-number" aria-hidden="true">
                      {index + 1}
                    </span>
                    <span>{step}</span>
                  </li>
                ))}
              </ol>
            </div>

            <div className="mcp-setup-subpanel">
              <h4>Prerequisites</h4>
              <ul className="mcp-setup-checklist">
                {client.prerequisites.map((item) => (
                  <li key={item}>
                    <Icon name="check" size={16} />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="mcp-setup-subpanel">
            <h4>Try it — Things you can ask</h4>
            <div className="mcp-tryit-list">
              {samplePrompts.map((sample) => (
                <div key={sample.prompt} className="mcp-tryit-card">
                  <div className="mcp-tryit-head">
                    <span className="mcp-tryit-quote">
                      “{sample.prompt}”
                    </span>
                    <CopyButton value={sample.prompt} label="Copy prompt" />
                  </div>
                  <p className="mcp-tryit-outcome">{sample.outcome}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </McpSection>

      <Callout variant="warning" title="Known limitations & security rules">
        <ul className="mcp-setup-limitations">
          {client.limitations.map((limitation) => (
            <li key={limitation}>{limitation}</li>
          ))}
          <li>
            Keep Supabase secret keys (<code>SUPABASE_SECRET_KEY</code>) and
            access tokens out of client configurations.
          </li>
        </ul>
      </Callout>

      {client.troubleshooting.length > 0 && (
        <McpSection>
          <McpSectionHeader title="Troubleshooting" />
          <Accordion
            className="mcp-setup-troubleshooting"
            defaultValue={client.troubleshooting[0]?.code}
            items={client.troubleshooting.map(({ code, guidance }) => ({
              value: code,
              title: <span>{code}</span>,
              content: <p>{guidance}</p>,
            }))}
          />
        </McpSection>
      )}

      <McpSection innerClassName="mcp-setup-pager">
        <div className="mcp-setup-pager-slot">
          {prevClient && (
            <Link
              href={`/settings/mcp/setup/${prevClient.id}`}
              className="mcp-setup-pager-link"
            >
              <Icon name="arrow-left" size={16} />
              <McpClientBadge client={prevClient.id} />
              <span>{prevClient.name}</span>
            </Link>
          )}
        </div>
        <div className="mcp-setup-pager-slot" data-align="end">
          {nextClient && (
            <Link
              href={`/settings/mcp/setup/${nextClient.id}`}
              className="mcp-setup-pager-link"
            >
              <span>{nextClient.name}</span>
              <McpClientBadge client={nextClient.id} />
              <Icon name="arrow" size={16} />
            </Link>
          )}
        </div>
      </McpSection>
    </McpConsoleLayout>
  )
}
