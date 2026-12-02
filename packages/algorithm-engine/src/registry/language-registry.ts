import type { SupportedLanguage } from "../core/contracts"

export interface LanguageMetadata {
  id: SupportedLanguage
  label: string
  shikiLanguage: string
  fileExtension: string
  canExecuteDirectly: boolean
  supportLabel: string
}

export const LANGUAGE_REGISTRY: Readonly<
  Record<SupportedLanguage, LanguageMetadata>
> = {
  typescript: {
    id: "typescript",
    label: "TypeScript",
    shikiLanguage: "typescript",
    fileExtension: ".ts",
    canExecuteDirectly: true,
    supportLabel: "Canonical executed trace",
  },
  pseudocode: {
    id: "pseudocode",
    label: "Pseudocode",
    shikiLanguage: "text",
    fileExtension: ".pseudo",
    canExecuteDirectly: false,
    supportLabel: "Synchronized reference",
  },
  python: {
    id: "python",
    label: "Python",
    shikiLanguage: "python",
    fileExtension: ".py",
    canExecuteDirectly: false,
    supportLabel: "Synchronized reference",
  },
  javascript: {
    id: "javascript",
    label: "JavaScript",
    shikiLanguage: "javascript",
    fileExtension: ".js",
    canExecuteDirectly: false,
    supportLabel: "Synchronized reference",
  },
  c: {
    id: "c",
    label: "C",
    shikiLanguage: "c",
    fileExtension: ".c",
    canExecuteDirectly: false,
    supportLabel: "Synchronized reference",
  },
  cpp: {
    id: "cpp",
    label: "C++",
    shikiLanguage: "cpp",
    fileExtension: ".cpp",
    canExecuteDirectly: false,
    supportLabel: "Synchronized reference",
  },
  java: {
    id: "java",
    label: "Java",
    shikiLanguage: "java",
    fileExtension: ".java",
    canExecuteDirectly: false,
    supportLabel: "Synchronized reference",
  },
}

export function getLanguageMetadata(id: SupportedLanguage): LanguageMetadata {
  return LANGUAGE_REGISTRY[id]
}
