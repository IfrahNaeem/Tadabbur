import { NextResponse } from "next/server";
import type { TypedSupabaseClient } from "@/lib/supabase/browser";
import { SupabaseAppError } from "@/lib/supabase/queries";

export type ClaudeQuotaResult = {
  allowed: boolean;
  used: number;
  remaining: number;
  limit: number | null;
};

/** Default: 10 calls/user/day in development. Set CLAUDE_DAILY_LIMIT=0 to disable. */
export function getDailyClaudeLimit(): number | null {
  const env = process.env.CLAUDE_DAILY_LIMIT;
  if (env === "0" || env === "unlimited") return null;
  if (env) {
    const parsed = Number.parseInt(env, 10);
    if (!Number.isNaN(parsed) && parsed > 0) return parsed;
  }
  if (process.env.NODE_ENV === "development") return 10;
  return null;
}

export function formatClaudeRateLimitMessage(limit: number): string {
  return `You've used all ${limit} AI insights for today. Your limit resets at midnight UTC — cached results are still available!`;
}

function utcToday(): string {
  return new Date().toISOString().slice(0, 10);
}

function startOfUtcDayIso(): string {
  const now = new Date();
  return new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())
  ).toISOString();
}

function isMissingSchemaError(error: { code?: string; message?: string }): boolean {
  const msg = (error.message ?? "").toLowerCase();
  return (
    error.code === "PGRST205" ||
    error.code === "42P01" ||
    error.code === "42883" ||
    msg.includes("schema cache") ||
    msg.includes("could not find the table") ||
    msg.includes("does not exist") ||
    msg.includes("consume_claude_quota")
  );
}

function parseQuotaPayload(data: unknown): ClaudeQuotaResult {
  const row = data as {
    allowed?: boolean;
    used?: number;
    remaining?: number | null;
    limit?: number | null;
  };

  const limit =
    row.limit === null || row.limit === undefined ? null : Number(row.limit);

  return {
    allowed: Boolean(row.allowed),
    used: Number(row.used ?? 0),
    remaining:
      row.remaining === null || row.remaining === undefined
        ? limit === null
          ? Infinity
          : 0
        : Number(row.remaining),
    limit,
  };
}

async function countTodayApiCalls(
  supabase: TypedSupabaseClient,
  userId: string
): Promise<number | null> {
  const { count, error } = await supabase
    .from("claude_api_calls")
    .select("*", { count: "exact", head: true })
    .eq("user_id", userId)
    .gte("created_at", startOfUtcDayIso());

  if (error) {
    if (isMissingSchemaError(error)) return null;
    throw new SupabaseAppError(error.message, error.code);
  }

  return count ?? 0;
}

async function countTodayDailyUsage(
  supabase: TypedSupabaseClient,
  userId: string
): Promise<number | null> {
  const usageDate = utcToday();
  const { data, error } = await supabase
    .from("claude_daily_usage")
    .select("call_count")
    .eq("user_id", userId)
    .eq("usage_date", usageDate)
    .maybeSingle();

  if (error) {
    if (isMissingSchemaError(error)) return null;
    throw new SupabaseAppError(error.message, error.code);
  }

  return data?.call_count ?? 0;
}

async function getTodayUsage(
  supabase: TypedSupabaseClient,
  userId: string
): Promise<number> {
  const dailyCount = await countTodayDailyUsage(supabase, userId);
  if (dailyCount !== null) return dailyCount;

  const apiCount = await countTodayApiCalls(supabase, userId);
  if (apiCount !== null) return apiCount;

  return 0;
}

/** Read-only check of today's usage (does not consume quota). */
export async function checkClaudeDailyQuota(
  supabase: TypedSupabaseClient,
  userId: string
): Promise<ClaudeQuotaResult> {
  const limit = getDailyClaudeLimit();
  if (limit === null) {
    return { allowed: true, used: 0, remaining: Infinity, limit: null };
  }

  const dailyCount = await countTodayDailyUsage(supabase, userId);
  const apiCount =
    dailyCount === null ? await countTodayApiCalls(supabase, userId) : null;

  if (dailyCount === null && apiCount === null) {
    return { allowed: true, used: 0, remaining: Infinity, limit: null };
  }

  const used = dailyCount ?? apiCount ?? 0;
  return {
    allowed: used < limit,
    used,
    remaining: Math.max(0, limit - used),
    limit,
  };
}

async function incrementDailyUsage(
  supabase: TypedSupabaseClient,
  userId: string,
  currentUsed: number
): Promise<boolean> {
  const usageDate = utcToday();
  const nextCount = currentUsed + 1;

  if (currentUsed === 0) {
    const { error } = await supabase.from("claude_daily_usage").insert({
      user_id: userId,
      usage_date: usageDate,
      call_count: 1,
    });
    if (!error) return true;
    if (!isMissingSchemaError(error)) {
      throw new SupabaseAppError(error.message, error.code);
    }
    return false;
  }

  const { error } = await supabase
    .from("claude_daily_usage")
    .update({ call_count: nextCount, updated_at: new Date().toISOString() })
    .eq("user_id", userId)
    .eq("usage_date", usageDate);

  if (!error) return true;
  if (!isMissingSchemaError(error)) {
    throw new SupabaseAppError(error.message, error.code);
  }
  return false;
}

async function reserveClaudeQuotaFallback(
  supabase: TypedSupabaseClient,
  userId: string,
  endpoint: string,
  limit: number
): Promise<ClaudeQuotaResult> {
  const used = await getTodayUsage(supabase, userId);

  if (used >= limit) {
    return { allowed: false, used, remaining: 0, limit };
  }

  await incrementDailyUsage(supabase, userId, used);
  await recordApiCall(supabase, userId, endpoint);

  const nextUsed = used + 1;
  return {
    allowed: true,
    used: nextUsed,
    remaining: Math.max(0, limit - nextUsed),
    limit,
  };
}

/**
 * Atomically checks the daily limit and records one Claude API call.
 * Call only when a cache miss will hit Claude (cached responses are free).
 */
export async function reserveClaudeQuota(
  supabase: TypedSupabaseClient,
  userId: string,
  endpoint: string
): Promise<ClaudeQuotaResult> {
  const limit = getDailyClaudeLimit();

  if (limit === null) {
    await recordApiCall(supabase, userId, endpoint);
    return { allowed: true, used: 0, remaining: Infinity, limit: null };
  }

  const { data, error } = await supabase.rpc("consume_claude_quota", {
    p_endpoint: endpoint,
    p_daily_limit: limit,
  });

  if (error) {
    if (isMissingSchemaError(error)) {
      return reserveClaudeQuotaFallback(supabase, userId, endpoint, limit);
    }
    throw new SupabaseAppError(error.message, error.code);
  }

  return parseQuotaPayload(data);
}

export function claudeRateLimitResponse(quota: ClaudeQuotaResult): NextResponse {
  const limit = quota.limit ?? getDailyClaudeLimit() ?? 10;
  return NextResponse.json(
    {
      error: formatClaudeRateLimitMessage(limit),
      rate_limited: true,
      used: quota.used,
      limit: quota.limit,
      remaining: 0,
    },
    { status: 429 }
  );
}

export function claudeRateLimitPlainResponse(quota: ClaudeQuotaResult): Response {
  const limit = quota.limit ?? getDailyClaudeLimit() ?? 10;
  return new Response(
    JSON.stringify({
      error: formatClaudeRateLimitMessage(limit),
      rate_limited: true,
      used: quota.used,
      limit: quota.limit,
      remaining: 0,
    }),
    {
      status: 429,
      headers: { "Content-Type": "application/json" },
    }
  );
}

export async function recordApiCall(
  supabase: TypedSupabaseClient,
  userId: string,
  endpoint: string
): Promise<void> {
  const { error } = await supabase.from("claude_api_calls").insert({
    user_id: userId,
    endpoint,
  });

  if (error && !isMissingSchemaError(error)) {
    throw new SupabaseAppError(error.message, error.code);
  }
}
