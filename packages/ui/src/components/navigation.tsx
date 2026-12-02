"use client"

import {
  Accordion as RadixAccordion,
  Collapsible as RadixCollapsible,
  Tabs as RadixTabs,
  ToggleGroup,
} from "radix-ui"
import { Fragment, useState, type ComponentProps, type ReactNode } from "react"
import { Icon } from "../icons/icon"
import { cn } from "../lib/utils"
import type { Choice } from "./forms"
import { Button, DisclosureIcon } from "./primitives"

export function Breadcrumb({
  items,
  label = "Breadcrumb",
  overflow,
}: {
  items: readonly { label: string; href?: string; link?: ReactNode }[]
  label?: string
  overflow?: ReactNode
}) {
  return (
    <nav aria-label={label}>
      <ol className="ui-breadcrumb">
        {items.map((item, index) => {
          const current = index === items.length - 1
          return (
            <Fragment key={index}>
              {index === 1 && overflow && (
                <li className="ui-breadcrumb-overflow">
                  <span aria-hidden="true">/</span>
                  {overflow}
                </li>
              )}
              <li
                data-collapsible={
                  overflow && index > 0 && !current ? true : undefined
                }
              >
                {index > 0 && <span aria-hidden="true">/</span>}
                {item.href && !current ? (
                  (item.link ?? <a href={item.href}>{item.label}</a>)
                ) : (
                  <span aria-current={current ? "page" : undefined}>
                    {item.label}
                  </span>
                )}
              </li>
            </Fragment>
          )
        })}
      </ol>
    </nav>
  )
}

export const Tabs = RadixTabs.Root
export function TabsList({
  className,
  ...props
}: ComponentProps<typeof RadixTabs.List>) {
  return <RadixTabs.List {...props} className={cn("ui-tabs-list", className)} />
}
export function TabsTrigger({
  className,
  ...props
}: ComponentProps<typeof RadixTabs.Trigger>) {
  return (
    <RadixTabs.Trigger
      {...props}
      className={cn("ui-tabs-trigger", className)}
    />
  )
}
export function TabsContent({
  className,
  ...props
}: ComponentProps<typeof RadixTabs.Content>) {
  return (
    <RadixTabs.Content
      {...props}
      className={cn("ui-tabs-content", className)}
    />
  )
}

export function SegmentedControl({
  options,
  value,
  defaultValue,
  onValueChange,
  label,
  className,
  renderOption,
}: {
  options: readonly Choice[]
  value?: string
  defaultValue?: string
  onValueChange?: (value: string) => void
  label: string
  className?: string
  renderOption?: (option: Choice, selected: boolean) => ReactNode
}) {
  const [internal, setInternal] = useState(
    defaultValue ?? options.find((option) => !option.disabled)?.value ?? "",
  )
  return (
    <ToggleGroup.Root
      type="single"
      value={value ?? internal}
      onValueChange={(next) => {
        if (next) {
          setInternal(next)
          onValueChange?.(next)
        }
      }}
      aria-label={label}
      className={cn("ui-segments", className)}
    >
      {options.map((option) => (
        <ToggleGroup.Item
          key={option.value}
          value={option.value}
          disabled={option.disabled}
          aria-label={option.label}
          title={renderOption ? option.label : undefined}
        >
          {renderOption
            ? renderOption(option, option.value === (value ?? internal))
            : option.label}
        </ToggleGroup.Item>
      ))}
    </ToggleGroup.Root>
  )
}

export interface NavigationItemProps extends ComponentProps<"a"> {
  active?: boolean
  disabled?: boolean
  icon?: ReactNode
  count?: ReactNode
}
export function NavigationItem({
  active,
  disabled,
  icon,
  count,
  className,
  children,
  ...props
}: NavigationItemProps) {
  const classes = cn("ui-nav-item", className)
  const content = (
    <>
      {icon}
      <span>{children}</span>
      {count !== undefined && <span className="ui-nav-count">{count}</span>}
    </>
  )
  if (disabled)
    return (
      <span aria-disabled="true" className={classes}>
        {content}
      </span>
    )
  return (
    <a
      {...props}
      className={classes}
      aria-current={active ? "page" : props["aria-current"]}
    >
      {content}
    </a>
  )
}

export function NavigationGroup({
  label,
  children,
  className,
}: {
  label: string
  children: ReactNode
  className?: string
}) {
  return (
    <div
      role="group"
      aria-label={label}
      className={cn("ui-nav-group", className)}
    >
      <span className="ui-nav-label" aria-hidden="true">
        {label}
      </span>
      {children}
    </div>
  )
}

export function SidebarItem({ className, ...props }: NavigationItemProps) {
  return (
    <NavigationItem {...props} className={cn("ui-sidebar-item", className)} />
  )
}
export function SidebarSection({
  collapsible,
  label,
  children,
  ...props
}: ComponentProps<typeof NavigationGroup> & { collapsible?: boolean }) {
  return collapsible ? (
    <Collapsible label={label} defaultOpen>
      <NavigationGroup {...props} label={label}>
        {children}
      </NavigationGroup>
    </Collapsible>
  ) : (
    <NavigationGroup {...props} label={label}>
      {children}
    </NavigationGroup>
  )
}

export function Pagination({
  page,
  total,
  onPageChange,
  label = "Pagination",
}: {
  page: number
  total: number
  onPageChange: (page: number) => void
  label?: string
}) {
  const first = Math.max(1, Math.min(page - 1, total - 2))
  const pages = Array.from(
    { length: Math.min(3, Math.max(total, 0)) },
    (_, index) => first + index,
  )
  return (
    <nav className="ui-pagination" aria-label={label}>
      <Button
        size="sm"
        variant="outline"
        disabled={page <= 1}
        onClick={() => onPageChange(page - 1)}
        aria-label="Previous page"
      >
        <Icon name="arrow" size={16} className="ui-rotate" />
      </Button>
      {pages.map((number) => (
        <Button
          key={number}
          size="sm"
          variant={number === page ? "secondary" : "ghost"}
          aria-label={`Page ${number}`}
          aria-current={number === page ? "page" : undefined}
          onClick={() => onPageChange(number)}
        >
          {number}
        </Button>
      ))}
      <Button
        size="sm"
        variant="outline"
        disabled={page >= total}
        onClick={() => onPageChange(page + 1)}
        aria-label="Next page"
      >
        <Icon name="arrow" size={16} />
      </Button>
    </nav>
  )
}

export function Accordion({
  items,
  value,
  defaultValue,
  onValueChange,
  className,
}: {
  items: readonly {
    value: string
    title: ReactNode
    content: ReactNode
    disabled?: boolean
  }[]
  value?: string
  defaultValue?: string
  onValueChange?: (value: string) => void
  className?: string
}) {
  return (
    <RadixAccordion.Root
      type="single"
      collapsible
      value={value}
      defaultValue={defaultValue}
      onValueChange={onValueChange}
      className={cn("ui-accordion", className)}
    >
      {items.map((item) => (
        <RadixAccordion.Item
          key={item.value}
          value={item.value}
          disabled={item.disabled}
          className="ui-accordion-item"
        >
          <RadixAccordion.Header>
            <RadixAccordion.Trigger className="ui-disclosure">
              {item.title}
              <DisclosureIcon />
            </RadixAccordion.Trigger>
          </RadixAccordion.Header>
          <RadixAccordion.Content className="ui-disclosure-content">
            {item.content}
          </RadixAccordion.Content>
        </RadixAccordion.Item>
      ))}
    </RadixAccordion.Root>
  )
}

export function Collapsible({
  label,
  children,
  className,
  ...props
}: ComponentProps<typeof RadixCollapsible.Root> & { label: ReactNode }) {
  return (
    <RadixCollapsible.Root
      {...props}
      className={cn("ui-collapsible", className)}
    >
      <RadixCollapsible.Trigger className="ui-disclosure">
        {label}
        <DisclosureIcon />
      </RadixCollapsible.Trigger>
      <RadixCollapsible.Content className="ui-disclosure-content">
        {children}
      </RadixCollapsible.Content>
    </RadixCollapsible.Root>
  )
}

export function Stepper({
  steps,
  current,
}: {
  steps: readonly string[]
  current: number
}) {
  return (
    <ol className="ui-stepper">
      {steps.map((step, index) => (
        <li
          key={index}
          aria-current={index === current ? "step" : undefined}
          data-complete={index < current || undefined}
          aria-label={index < current ? `${step}, complete` : undefined}
        >
          <span aria-hidden="true">
            {index < current ? <Icon name="check" size={12} /> : index + 1}
          </span>
          {step}
        </li>
      ))}
    </ol>
  )
}

export interface TreeNode {
  id: string
  label: string
  href?: string
  children?: readonly TreeNode[]
}
export function TreeView({
  items,
  label,
  defaultExpanded = [],
}: {
  items: readonly TreeNode[]
  label: string
  defaultExpanded?: readonly string[]
}) {
  function render(nodes: readonly TreeNode[]) {
    return (
      <ul className="ui-tree-list">
        {nodes.map((node) => (
          <li key={node.id}>
            {node.children?.length ? (
              <details open={defaultExpanded.includes(node.id) || undefined}>
                <summary>
                  <Icon name="folder" size={16} />
                  {node.label}
                </summary>
                {render(node.children)}
              </details>
            ) : node.href ? (
              <NavigationItem
                href={node.href}
                icon={<Icon name="code" size={16} />}
              >
                {node.label}
              </NavigationItem>
            ) : (
              <span className="ui-tree-leaf">
                <Icon name="code" size={16} />
                {node.label}
              </span>
            )}
          </li>
        ))}
      </ul>
    )
  }
  return (
    <nav className="ui-tree" aria-label={label}>
      {render(items)}
    </nav>
  )
}
