import { toLocalDateKey } from "@rabit/workspace"
import type { Metadata } from "next"
import { PlannerView } from "@/features/workspace/components/planner-view"
import { requireWorkspacePageAccess } from "@/features/workspace/services/workspace-page-guard"
import {
  mapNotebookRow,
  mapStudyTaskRow,
} from "@/features/workspace/services/workspace.server"
import { createSupabaseServerClient } from "@/lib/supabase/server"

export const dynamic = "force-dynamic"

export const metadata: Metadata = {
  title: "Study planner",
}

export default async function WorkspacePlannerPage() {
  const { userId } = await requireWorkspacePageAccess("/workspace/planner")
  const supabase = await createSupabaseServerClient()

  const [taskRes, nbRes, prefsRes] = await Promise.all([
    supabase
      .from("study_tasks")
      .select("*")
      .eq("user_id", userId)
      .order("planned_date", { ascending: true })
      .limit(250),
    supabase
      .from("notebooks")
      .select("*")
      .eq("user_id", userId)
      .is("deleted_at", null)
      .order("sort_order", { ascending: true }),
    supabase
      .from("user_preferences")
      .select("timezone")
      .eq("user_id", userId)
      .maybeSingle(),
  ])

  const todayDateKey = toLocalDateKey(
    new Date(),
    prefsRes.data?.timezone ?? "UTC",
  )

  return (
    <PlannerView
      initialTasks={(taskRes.data ?? []).map(mapStudyTaskRow)}
      notebooks={(nbRes.data ?? []).map(mapNotebookRow)}
      todayDateKey={todayDateKey}
    />
  )
}
