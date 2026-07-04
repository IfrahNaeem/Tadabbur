"use client";

import { useState } from "react";
import { format } from "date-fns";
import { Loader2, Sparkles } from "lucide-react";
import { motion } from "framer-motion";
import type { WeeklyReport } from "@/types";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import { useToast } from "@/components/ui/Toaster";
import { isReportFromThisWeek } from "@/lib/progress";

interface WeeklyReportCardProps {
  latestReport: WeeklyReport | null;
}

type GeneratedReport = {
  summary: string;
  best_insight: string;
  theme: string;
  next_surah: string;
  action_step: string;
  saved_at?: string;
};

export default function WeeklyReportCard({ latestReport }: WeeklyReportCardProps) {
  const { toast } = useToast();
  const [report, setReport] = useState<WeeklyReport | null>(latestReport);
  const [loading, setLoading] = useState(false);

  const hasThisWeek = report ? isReportFromThisWeek(report.created_at) : false;

  const handleGenerate = async () => {
    setLoading(true);
    try {
      const response = await fetch("/api/claude/weekly-report");
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error ?? "Failed to generate report");
      }

      if (data.insufficient_data) {
        toast({
          title: "Not enough reflections yet",
          description: `Write at least ${data.required} tadabbur notes this week (${data.notes_count} so far).`,
          variant: "error",
        });
        return;
      }

      const generated = data.report as GeneratedReport;
      setReport({
        id: data.id,
        user_id: "",
        summary: generated.summary,
        best_insight: generated.best_insight,
        theme: generated.theme,
        next_surah: generated.next_surah,
        action_step: generated.action_step,
        created_at: data.saved_at ?? new Date().toISOString(),
      });

      toast({ title: "Weekly report generated", variant: "success" });
    } catch (err) {
      toast({
        title: "Could not generate report",
        description: err instanceof Error ? err.message : "Try again later",
        variant: "error",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.section
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, delay: 0.2 }}
    >
      <Card variant="elevated" className="space-y-4 h-full">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-navy flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-gold" />
              Weekly growth report
            </h2>
            {report && (
              <p className="text-xs text-navy-light mt-1">
                Generated {format(new Date(report.created_at), "MMM d, yyyy")}
              </p>
            )}
          </div>
        </div>

        {report && hasThisWeek ? (
          <div className="space-y-4 text-sm">
            <ReportBlock title="Summary" content={report.summary} />
            <ReportBlock title="Best insight" content={report.best_insight} highlight />
            <ReportBlock title="Dominant theme" content={report.theme} />
            <ReportBlock title="Next focus" content={report.next_surah} />
            <ReportBlock title="Action step" content={report.action_step} />
          </div>
        ) : report ? (
          <div className="space-y-4">
            <p className="text-sm text-navy-light">
              Your last report is from an earlier week. Generate a fresh one based on
              this week&apos;s reflections.
            </p>
            <div className="space-y-3 text-sm opacity-80">
              <ReportBlock title="Previous summary" content={report.summary} />
              <ReportBlock title="Previous theme" content={report.theme} />
            </div>
            <Button
              type="button"
              variant="primary"
              onClick={() => void handleGenerate()}
              disabled={loading}
              className="w-full"
            >
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin mr-2" />
              ) : (
                <Sparkles className="h-4 w-4 mr-2" />
              )}
              Generate this week&apos;s report
            </Button>
          </div>
        ) : (
          <div className="space-y-4">
            <p className="text-sm text-navy-light leading-relaxed">
              Claude will review your tadabbur from the last 7 days and surface patterns,
              your strongest insight, and where to focus next.
            </p>
            <Button
              type="button"
              variant="primary"
              onClick={() => void handleGenerate()}
              disabled={loading}
              className="w-full"
            >
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin mr-2" />
              ) : (
                <Sparkles className="h-4 w-4 mr-2" />
              )}
              Generate this week&apos;s report
            </Button>
          </div>
        )}
      </Card>
    </motion.section>
  );
}

function ReportBlock({
  title,
  content,
  highlight = false,
}: {
  title: string;
  content: string;
  highlight?: boolean;
}) {
  return (
    <div>
      <p className="text-xs font-semibold uppercase tracking-wider text-navy-light mb-1">
        {title}
      </p>
      <p
        className={
          highlight
            ? "text-navy font-medium leading-relaxed border-l-2 border-gold pl-3"
            : "text-navy leading-relaxed"
        }
      >
        {content}
      </p>
    </div>
  );
}
