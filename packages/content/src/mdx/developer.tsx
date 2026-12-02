import { Badge, CopyButton } from "@rabit/ui"
import { Icon } from "@rabit/ui/icons"
import katex from "katex"
import type { ReactNode } from "react"
import { CodeBlock, type CodeExample } from "../code/code-block"
import { StaticTechnicalTable } from "../tables/static-table"

export type FileEntry = {
  name: string
  children?: readonly FileEntry[]
  active?: boolean
  open?: boolean
}

export function FileTree({
  files,
  path = "",
}: {
  files: readonly FileEntry[]
  path?: string
}) {
  return (
    <ul className="rc-file-tree">
      {files.map((file, index) => {
        const current = path ? path + "/" + file.name : file.name
        const label = (
          <>
            <Icon name={file.children ? "folder" : "code"} size={16} />
            <code>{file.name}</code>
          </>
        )
        return (
          <li key={index} data-current={file.active || undefined}>
            {file.children ? (
              <details open={file.open}>
                <summary>{label}</summary>
                <FileTree files={file.children} path={current} />
              </details>
            ) : (
              <div>
                {label}
                <CopyButton
                  value={current}
                  label={"Copy path for " + file.name}
                />
              </div>
            )}
          </li>
        )
      })}
    </ul>
  )
}

export function MathBlock({ expression }: { expression: string }) {
  const html = katex.renderToString(expression.slice(0, 4000), {
    displayMode: true,
    output: "htmlAndMathml",
    trust: false,
    throwOnError: false,
    maxExpand: 100,
    maxSize: 20,
  })
  return (
    <div
      className="rc-math"
      tabIndex={0}
      role="region"
      aria-label="Equation"
      dangerouslySetInnerHTML={{ __html: html }}
    />
  )
}

export type Parameter = {
  name: string
  type: string
  required?: boolean
  description: ReactNode
}

export function ParameterTable({
  parameters,
  title = "Parameters",
}: {
  parameters: readonly Parameter[]
  title?: string
}) {
  return (
    <StaticTechnicalTable title={title}>
      <thead>
        <tr>
          <th scope="col">Name</th>
          <th scope="col">Type</th>
          <th scope="col">Required</th>
          <th scope="col">Description</th>
        </tr>
      </thead>
      <tbody>
        {parameters.map(({ name, type, required, description }) => (
          <tr key={name}>
            <th scope="row">
              <code>{name}</code>
            </th>
            <td>
              <code>{type}</code>
            </td>
            <td>{required ? "Yes" : "No"}</td>
            <td>{description}</td>
          </tr>
        ))}
      </tbody>
    </StaticTechnicalTable>
  )
}

export function APIEndpoint({
  method,
  path,
  description,
  auth,
  parameters,
  request,
  response,
  statuses,
  children,
}: {
  method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE" | "HEAD" | "OPTIONS"
  path: string
  description?: ReactNode
  auth?: ReactNode
  parameters?: readonly Parameter[]
  request?: CodeExample
  response?: CodeExample
  statuses?: readonly { code: number; description: string }[]
  children?: ReactNode
}) {
  const tone =
    method === "DELETE"
      ? "danger"
      : method === "GET"
        ? "information"
        : "success"
  return (
    <section className="rc-endpoint">
      <div>
        <Badge tone={tone}>{method}</Badge>
        <code>{path}</code>
        <CopyButton value={path} label="Copy endpoint path" />
      </div>
      {description && <p>{description}</p>}
      {auth && (
        <p>
          <strong>Authentication</strong> {auth}
        </p>
      )}
      {parameters && <ParameterTable parameters={parameters} />}
      {request && <CodeBlock {...request} />}
      {response && <CodeBlock {...response} />}
      {statuses && (
        <ul>
          {statuses.map(({ code, description }) => (
            <li key={code}>
              <code>{code}</code> {description}
            </li>
          ))}
        </ul>
      )}
      {children}
    </section>
  )
}

export function ResponseExample({
  status,
  ...example
}: CodeExample & { status: number }) {
  return (
    <section className="rc-response">
      <Badge tone={status >= 400 ? "danger" : "success"}>HTTP {status}</Badge>
      <CodeBlock {...example} />
    </section>
  )
}

export function DiffBlock(props: Omit<CodeExample, "language">) {
  return <CodeBlock {...props} language="diff" />
}
