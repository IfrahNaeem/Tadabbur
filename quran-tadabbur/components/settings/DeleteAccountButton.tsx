"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, Trash2 } from "lucide-react";
import { createBrowserSupabaseClient } from "@/lib/supabase";

type Step = "idle" | "confirm" | "deleting" | "done";

export default function DeleteAccountButton() {
  const [step, setStep] = useState<Step>("idle");
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  const handleDelete = async () => {
    setStep("deleting");
    setError(null);

    try {
      const res = await fetch("/api/account/delete", { method: "DELETE" });

      if (!res.ok) {
        const body = (await res.json()) as { error?: string };
        throw new Error(body.error ?? "Failed to delete account");
      }

      setStep("done");

      const supabase = createBrowserSupabaseClient();
      await supabase.auth.signOut();

      router.push("/?deleted=1");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
      setStep("confirm");
    }
  };

  if (step === "idle") {
    return (
      <button
        type="button"
        onClick={() => setStep("confirm")}
        className="flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-red-400 border border-red-400/40 rounded-lg hover:bg-red-400/10 hover:border-red-400 transition-colors"
      >
        <Trash2 className="h-4 w-4" />
        Delete My Account
      </button>
    );
  }

  if (step === "confirm") {
    return (
      <div className="rounded-xl border border-red-400/40 bg-red-400/5 p-5 space-y-4">
        <div className="flex items-start gap-3">
          <AlertTriangle className="h-5 w-5 text-red-400 mt-0.5 shrink-0" />
          <div>
            <p className="text-sm font-semibold text-red-300">
              Permanently delete your account?
            </p>
            <p className="mt-1 text-xs text-cream/70 leading-relaxed">
              This will immediately and permanently delete:
            </p>
            <ul className="mt-2 text-xs text-cream/60 list-disc list-inside space-y-0.5">
              <li>All Tadabbur journal entries</li>
              <li>All prayer history and Qaza debt records</li>
              <li>All Tasbeeh counts and habits</li>
              <li>All Quran reading history and streaks</li>
              <li>All bookmarks and vocabulary</li>
              <li>All community feed posts</li>
              <li>Your profile and authentication account</li>
            </ul>
            <p className="mt-2 text-xs text-red-400 font-medium">
              This cannot be undone.
            </p>
          </div>
        </div>

        {error && (
          <p className="text-xs text-red-400 bg-red-400/10 rounded-lg px-3 py-2">
            {error}
          </p>
        )}

        <div className="flex gap-3">
          <button
            type="button"
            onClick={() => { setStep("idle"); setError(null); }}
            className="flex-1 px-4 py-2 text-sm font-medium text-cream border border-gold/30 rounded-lg hover:bg-navy-light transition-colors"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => void handleDelete()}
            className="flex-1 px-4 py-2 text-sm font-medium text-white bg-red-600 rounded-lg hover:bg-red-700 transition-colors"
          >
            Yes, Delete Everything
          </button>
        </div>
      </div>
    );
  }

  if (step === "deleting") {
    return (
      <div className="flex items-center gap-3 text-sm text-cream/60">
        <div className="h-4 w-4 rounded-full border-2 border-gold/40 border-t-gold animate-spin" />
        Deleting your account…
      </div>
    );
  }

  return (
    <p className="text-sm text-green-400">Account deleted. Redirecting…</p>
  );
}
