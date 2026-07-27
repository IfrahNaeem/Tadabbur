import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { handleRouteError, jsonError, requireAuth } from "@/lib/api/auth";

/**
 * DELETE /api/account/delete
 *
 * Permanently deletes the authenticated user's account and all associated data.
 * Because every user-owned table has ON DELETE CASCADE from auth.users,
 * a single admin.deleteUser() removes everything: public.users, tadabbur_notes,
 * bookmarks, community_feed, namaz_tracker, qaza_debt, tasbeeh, vocabulary,
 * reading logs, streaks, dua_progress, adhkar, claude_usage, weekly_reports, etc.
 */
export async function DELETE() {
  const auth = await requireAuth();
  if (!auth.ok) return auth.response;

  const { user } = auth.ctx;

  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;

  if (!serviceRoleKey || !supabaseUrl) {
    return jsonError("Server configuration error: service role key not set", 500);
  }

  try {
    const adminClient = createClient(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const { error } = await adminClient.auth.admin.deleteUser(user.id);

    if (error) {
      return jsonError(`Failed to delete account: ${error.message}`, 500);
    }

    return NextResponse.json({ deleted: true });
  } catch (error) {
    return handleRouteError(error, "Failed to delete account");
  }
}
