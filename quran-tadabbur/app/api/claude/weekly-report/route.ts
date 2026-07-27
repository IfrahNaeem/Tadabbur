import { NextResponse } from "next/server";
import { getWeeklyTadabburReport } from "@/lib/claude";
import { handleRouteError, requireAuth, requireClaudeKey } from "@/lib/api/auth";
import {
  claudeRateLimitResponse,
  reserveClaudeQuota,
} from "@/lib/api/rateLimit";
import {
  getNotesFromLast7Days,
  saveWeeklyReport,
} from "@/lib/supabase/queries";

const ENDPOINT = "weekly-report";
const MIN_NOTES = 3;

export async function GET() {
  const claudeGuard = requireClaudeKey();
  if (claudeGuard) return claudeGuard;

  const auth = await requireAuth();
  if (!auth.ok) return auth.response;

  const { supabase, user } = auth.ctx;

  try {
    const notes = await getNotesFromLast7Days(supabase, user.id);

    if (notes.length < MIN_NOTES) {
      return NextResponse.json({
        insufficient_data: true,
        notes_count: notes.length,
        required: MIN_NOTES,
      });
    }

    const quota = await reserveClaudeQuota(supabase, user.id, ENDPOINT);
    if (!quota.allowed) {
      return claudeRateLimitResponse(quota);
    }

    const report = await getWeeklyTadabburReport(notes);

    const saved = await saveWeeklyReport(supabase, {
      user_id: user.id,
      summary: report.summary,
      best_insight: report.best_insight,
      theme: report.theme,
      next_surah: report.next_surah,
      action_step: report.action_step,
    });

    return NextResponse.json({
      insufficient_data: false,
      report,
      saved_at: saved.created_at,
      id: saved.id,
    });
  } catch (error) {
    return handleRouteError(error, "Failed to generate weekly report");
  }
}
