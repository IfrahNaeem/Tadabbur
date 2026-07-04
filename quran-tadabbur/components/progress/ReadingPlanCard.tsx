"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { motion } from "framer-motion";
import { Calendar, Settings2, TrendingDown, TrendingUp, Minus } from "lucide-react";
import type { ReadingPlan } from "@/types";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import Modal from "@/components/ui/Modal";
import { useToast } from "@/components/ui/Toaster";
import {
  READING_PLAN_LABELS,
  type PlanPace,
  type ReadingPlanStatus,
} from "@/lib/progress";
import { createBrowserSupabaseClient } from "@/lib/supabase";
import { cn } from "@/lib/utils";

interface ReadingPlanCardProps {
  userId: string;
  readingPlan: ReadingPlan;
  dailyGoal: number;
  versesRead: number;
  planStatus: ReadingPlanStatus;
}

const PLAN_OPTIONS: ReadingPlan[] = ["30", "60", "90", "365", "custom"];

const PACE_CONFIG: Record<
  PlanPace,
  { label: string; icon: typeof TrendingUp; className: string }
> = {
  ahead: {
    label: "Ahead of schedule",
    icon: TrendingUp,
    className: "text-emerald-700 bg-emerald-50 border-emerald-200",
  },
  "on-track": {
    label: "On track",
    icon: Minus,
    className: "text-navy bg-cream-dark border-cream-dark",
  },
  behind: {
    label: "Behind schedule",
    icon: TrendingDown,
    className: "text-amber-800 bg-amber-50 border-amber-200",
  },
};

export default function ReadingPlanCard({
  userId,
  readingPlan,
  dailyGoal,
  versesRead,
  planStatus,
}: ReadingPlanCardProps) {
  const { toast } = useToast();
  const router = useRouter();
  const [plan, setPlan] = useState(readingPlan);
  const [goal, setGoal] = useState(dailyGoal);
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [draftPlan, setDraftPlan] = useState(readingPlan);
  const [draftGoal, setDraftGoal] = useState(dailyGoal);

  const pace = PACE_CONFIG[planStatus.pace];
  const PaceIcon = pace.icon;

  const handleSave = async () => {
    setSaving(true);
    try {
      const supabase = createBrowserSupabaseClient();
      const { error } = await supabase
        .from("users")
        .update({
          reading_plan: draftPlan,
          daily_goal: draftGoal,
        })
        .eq("id", userId);

      if (error) throw error;

      setPlan(draftPlan);
      setGoal(draftGoal);
      setModalOpen(false);
      toast({ title: "Reading plan updated", variant: "success" });
      router.refresh();
    } catch (err) {
      toast({
        title: "Could not update plan",
        description: err instanceof Error ? err.message : "Try again",
        variant: "error",
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <motion.section
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, delay: 0.25 }}
      >
        <Card variant="elevated" className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
            <div>
              <h2 className="text-lg font-semibold text-navy flex items-center gap-2">
                <Calendar className="h-5 w-5 text-gold" />
                Reading plan
              </h2>
              <p className="text-sm text-navy-light mt-1">
                {READING_PLAN_LABELS[plan]}
                {plan === "custom" && ` · ${goal} verses/day`}
              </p>
            </div>
            <span
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold shrink-0",
                pace.className
              )}
            >
              <PaceIcon className="h-3.5 w-3.5" />
              {pace.label}
            </span>
          </div>

          <div>
            <div className="flex items-baseline justify-between mb-2">
              <p className="text-sm font-medium text-navy">
                {versesRead.toLocaleString()} of {planStatus.planTarget.toLocaleString()} verses
              </p>
              <span className="text-xs font-semibold text-gold-dark">
                {planStatus.progressPct}%
              </span>
            </div>
            <div className="h-3 rounded-full bg-cream-dark overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${planStatus.progressPct}%` }}
                transition={{ duration: 0.9, ease: "easeOut" }}
                className="h-full rounded-full bg-gradient-to-r from-gold/70 to-gold"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 text-sm">
            <div className="rounded-lg bg-cream-dark/60 px-3 py-2">
              <p className="text-xs text-navy-light">Days remaining</p>
              <p className="font-semibold text-navy">{planStatus.daysRemaining}</p>
            </div>
            <div className="rounded-lg bg-cream-dark/60 px-3 py-2">
              <p className="text-xs text-navy-light">Expected by now</p>
              <p className="font-semibold text-navy">
                {planStatus.expectedVerses.toLocaleString()} verses
              </p>
            </div>
          </div>

          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => {
              setDraftPlan(plan);
              setDraftGoal(goal);
              setModalOpen(true);
            }}
            className="w-full sm:w-auto"
          >
            <Settings2 className="h-4 w-4 mr-2" />
            Adjust plan
          </Button>
        </Card>
      </motion.section>

      <Modal
        open={modalOpen}
        onOpenChange={setModalOpen}
        title="Adjust reading plan"
      >
        <div className="space-y-4">
          <div className="space-y-2">
            <p className="text-sm font-medium text-navy">Plan duration</p>
            <div className="grid grid-cols-2 gap-2">
              {PLAN_OPTIONS.map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => setDraftPlan(option)}
                  className={cn(
                    "rounded-lg border px-3 py-2 text-sm text-left transition-colors",
                    draftPlan === option
                      ? "border-gold bg-gold/15 text-navy font-medium"
                      : "border-cream-dark text-navy-light hover:border-gold/40"
                  )}
                >
                  {READING_PLAN_LABELS[option]}
                </button>
              ))}
            </div>
          </div>

          {draftPlan === "custom" && (
            <div className="space-y-2">
              <label htmlFor="daily-goal" className="text-sm font-medium text-navy">
                Daily verse goal
              </label>
              <input
                id="daily-goal"
                type="number"
                min={1}
                max={300}
                value={draftGoal}
                onChange={(e) => setDraftGoal(Number(e.target.value) || 1)}
                className="w-full rounded-lg border border-cream-dark bg-white px-3 py-2 text-sm text-navy focus:outline-none focus:ring-2 focus:ring-gold/40"
              />
            </div>
          )}

          <div className="flex gap-2 pt-2">
            <Button
              type="button"
              variant="primary"
              className="flex-1"
              disabled={saving}
              onClick={() => void handleSave()}
            >
              {saving ? "Saving…" : "Save plan"}
            </Button>
            <Button
              type="button"
              variant="ghost"
              onClick={() => setModalOpen(false)}
            >
              Cancel
            </Button>
          </div>
        </div>
      </Modal>
    </>
  );
}
