"use client"

import {
  ALL_SUPPORTED_LANGUAGES,
  resolveValidatedAlgorithm,
} from "./helpers"
import { SourceCodePanel } from "@/features/algorithms/components/source-code-panel"
import type { SupportedLanguage } from "@rabit/algorithm-engine"
import { Card, CardContent } from "@rabit/ui"
import { useMemo, useState } from "react"

export function SourceCodeTabs({
  algorithmId,
  languages,
  initialLanguage = "typescript",
}: {
  algorithmId: string
  languages?: readonly string[]
  initialLanguage?: SupportedLanguage
}) {
  const def = useMemo(
    () => resolveValidatedAlgorithm({ algorithmId, languages }),
    [algorithmId, languages],
  )
  const filtered = useMemo(() => {
    const allowed = new Set(languages ?? ALL_SUPPORTED_LANGUAGES)
    const list = def.sourceCode.filter((item) => allowed.has(item.language))
    return list.length > 0 ? list : def.sourceCode
  }, [def.sourceCode, languages])

  const [selectedLanguage, setSelectedLanguage] = useState<SupportedLanguage>(() =>
    filtered.some((d) => d.language === initialLanguage)
      ? initialLanguage
      : (filtered[0]?.language ?? "typescript"),
  )

  return (
    <Card variant="framed" style={{ marginBlock: "1rem" }}>
      <CardContent style={{ padding: "0.75rem" }}>
        <SourceCodePanel
          definitions={filtered}
          selectedLanguage={selectedLanguage}
          onChangeLanguage={setSelectedLanguage}
        />
      </CardContent>
    </Card>
  )
}
