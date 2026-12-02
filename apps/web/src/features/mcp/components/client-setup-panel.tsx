"use client"

import { CodeBlock } from "@rabit/content"
import {
  mcpClientCatalog,
  type McpClientGuide,
  type McpClientId,
} from "@rabit/mcp-core/contracts"
import {
  Accordion,
  Badge,
  Button,
  Callout,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@rabit/ui"
import { Icon } from "@rabit/ui/icons"
import Link from "next/link"
import { RabitIllustration } from "@/components/illustrations"
import { buildClientConfigSnippets } from "../contracts"
import {
  EndpointDisplay,
  McpClientBadge,
  McpConsoleLayout,
} from "./mcp-console-layout"
import "@rabit/content/styles.css"

function ClientGuide({
  client,
  endpoint,
}: {
  client: McpClientGuide
  endpoint: string | null
}) {
  const snippets = buildClientConfigSnippets(client.id, endpoint)
  const locallyVerified = client.verificationStatus === "verified_local_stdio"
  const features = [
    client.supports.tools && "Tools",
    client.supports.resources && "Resources",
    client.supports.prompts && "Prompts",
  ].filter(Boolean)

  return (
    <div className="mcp-setup-guide">
      <div className="mcp-section-header mcp-setup-guide-header">
        <div className="mcp-client-identity">
          <McpClientBadge client={client.id} />
          <div>
            <h3>{client.name}</h3>
            <p>{client.category}</p>
          </div>
        </div>
        <Badge tone={locallyVerified ? "success" : "information"}>
          {locallyVerified ? "Local STDIO verified" : "Documented OAuth 2.1"}
        </Badge>
      </div>
      <p className="mcp-setup-summary">{client.summary}</p>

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
          <dd>OAuth 2.1 + PKCE (S256)</dd>
        </div>
      </dl>

      <div className="mcp-setup-columns">
        <div className="mcp-setup-instructions">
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
          <div className="mcp-setup-subpanel">
            <h4>Setup steps</h4>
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
        </div>

        <div className="mcp-setup-subpanel mcp-setup-examples">
          <h4>Configuration</h4>
          {snippets.remoteHttpSnippet && (
            <CodeBlock
              language={
                snippets.remoteHttpSnippet.startsWith("{") ? "json" : "text"
              }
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
      </div>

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
        <div className="mcp-setup-subpanel">
          <h4>Troubleshooting</h4>
          <Accordion
            className="mcp-setup-troubleshooting"
            defaultValue={client.troubleshooting[0]?.code}
            items={client.troubleshooting.map(({ code, guidance }) => ({
              value: code,
              title: <span>{code}</span>,
              content: <p>{guidance}</p>,
            }))}
          />
        </div>
      )}
    </div>
  )
}

export function ClientSetupPanel({
  authenticated,
  endpoint,
  isLocalDevelopment,
  initialClientId,
}: {
  authenticated: boolean
  endpoint: string | null
  isLocalDevelopment: boolean
  initialClientId?: McpClientId
}) {
  return (
    <McpConsoleLayout
      section="setup"
      title="Client integration guides"
      description="Connect external AI assistants and editors using Streamable HTTP OAuth 2.1 or local public STDIO mode."
      authenticated={authenticated}
      actions={
        authenticated ? (
          <Button asChild size="sm" variant="outline">
            <Link href="/settings/mcp/connections">View connections</Link>
          </Button>
        ) : (
          <Button asChild size="sm" variant="primary">
            <Link href="/auth?next=%2Fsettings%2Fmcp">
              Sign in to manage grants
            </Link>
          </Button>
        )
      }
    >
      <section className="mcp-section mcp-setup-endpoint">
        <div className="mcp-section-header mcp-setup-endpoint-heading">
          <RabitIllustration
            name="documentation"
            size="sm"
            className="mcp-setup-endpoint-art"
            decorative
          />
          <h2>Active MCP endpoint</h2>
        </div>
        <EndpointDisplay
          endpoint={endpoint}
          isLocalDevelopment={isLocalDevelopment}
        />
      </section>

      <section className="mcp-section mcp-setup">
        <div className="mcp-section-header">
          <h2>Select a client</h2>
        </div>
        <Tabs defaultValue={initialClientId ?? "claude"}>
          <TabsList
            className="mcp-setup-client-tabs"
            aria-label="Supported MCP clients"
          >
            {mcpClientCatalog.map((client) => (
              <TabsTrigger
                key={client.id}
                value={client.id}
                aria-label={client.name}
              >
                <McpClientBadge client={client.id} />
                <span>{client.id === "custom" ? "Custom" : client.name}</span>
              </TabsTrigger>
            ))}
          </TabsList>

          {mcpClientCatalog.map((client) => (
            <TabsContent key={client.id} value={client.id}>
              <ClientGuide client={client} endpoint={endpoint} />
            </TabsContent>
          ))}
        </Tabs>
      </section>
    </McpConsoleLayout>
  )
}
