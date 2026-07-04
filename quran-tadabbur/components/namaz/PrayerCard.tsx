"use client";

import { useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import Button from "@/components/ui/Button";
import {
  PRAYER_META,
  JUMMAH_RAKAAT,
  statusColor,
  type PrayerName,
  type PrayerStatus,
} from "@/lib/namaz";
import { formatPrayerTime } from "@/lib/prayerTimes";
import type { NamazTracker } from "@/types";
import { cn } from "@/lib/utils";

type PrayerCardProps = {
  row: NamazTracker;
  time?: string;
  showJummah?: boolean;
  onStatusChange: (
    id: string,
    status: PrayerStatus,
    options?: { isQaza?: boolean; addToDebt?: boolean; removeFromDebt?: boolean }
  ) => Promise<void>;
};

export default function PrayerCard({
  row,
  time,
  showJummah,
  onStatusChange,
}: PrayerCardProps) {
  const name = row.prayer_name as PrayerName;
  const meta = PRAYER_META[name];
  const [expanded, setExpanded] = useState(false);
  const [qazaPrompt, setQazaPrompt] = useState(false);
  const [saving, setSaving] = useState(false);

  const handleStatus = async (
    status: PrayerStatus,
    options?: { isQaza?: boolean; addToDebt?: boolean; removeFromDebt?: boolean }
  ) => {
    setSaving(true);
    try {
      await onStatusChange(row.id, status, options);
      setQazaPrompt(false);
    } finally {
      setSaving(false);
    }
  };

  const rakaat = showJummah && name === "Zuhr" ? JUMMAH_RAKAAT : meta.rakaat;
  const total = showJummah && name === "Zuhr" ? 14 : meta.totalRakaat;

  return (
    <article
      className={cn(
        "rounded-xl border-2 p-4 transition-colors",
        statusColor(row.status as PrayerStatus)
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xl">{meta.emoji}</span>
            <div>
              <h3 className="font-semibold text-navy">
                {showJummah && name === "Zuhr" ? "JUMMAH" : name.toUpperCase()}{" "}
                <span className="font-arabic text-base">{meta.arabic}</span>
              </h3>
              <p className="text-xs text-navy-light">{meta.summary}</p>
            </div>
          </div>
        </div>
        {time && (
          <p className="text-sm font-medium text-navy shrink-0">{formatPrayerTime(time)}</p>
        )}
      </div>

      <div className="flex flex-wrap gap-2 mt-4">
        <Button
          size="sm"
          variant={row.status === "prayed" ? "primary" : "ghost"}
          disabled={saving}
          onClick={() => void handleStatus("prayed", { isQaza: false })}
          className={row.status === "prayed" ? "" : "border border-emerald-300"}
        >
          ✓ Prayed
        </Button>
        <Button
          size="sm"
          variant={row.status === "qaza" ? "primary" : "ghost"}
          disabled={saving}
          onClick={() => setQazaPrompt(true)}
          className={row.status === "qaza" ? "" : "border border-amber-300"}
        >
          ⏰ Qaza
        </Button>
        <Button
          size="sm"
          variant={row.status === "missed" ? "secondary" : "ghost"}
          disabled={saving}
          onClick={() => void handleStatus("missed", { addToDebt: true, isQaza: false })}
          className={row.status === "missed" ? "" : "border border-red-300 text-red-700"}
        >
          ✗ Missed
        </Button>
      </div>

      {qazaPrompt && (
        <div className="mt-3 rounded-lg bg-amber-50 border border-amber-200 p-3 space-y-2">
          <p className="text-sm font-medium text-navy">Did you make it up yet?</p>
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              disabled={saving}
              onClick={() =>
                void handleStatus("prayed", { isQaza: true, removeFromDebt: true })
              }
            >
              Yes, I prayed it as Qaza
            </Button>
            <Button
              size="sm"
              variant="ghost"
              disabled={saving}
              onClick={() => void handleStatus("qaza", { isQaza: true, addToDebt: true })}
            >
              Not yet
            </Button>
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={() => setExpanded((e) => !e)}
        className="mt-3 flex items-center gap-1 text-xs text-navy-light hover:text-navy"
      >
        {expanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
        {expanded ? "Hide" : "Show"} rakaat breakdown
      </button>

      {expanded && (
        <ul className="mt-2 space-y-1 text-sm text-navy-light">
          {rakaat.map((r) => (
            <li key={r.label} className="flex items-start gap-2">
              <span className="text-gold">●</span>
              <span className={r.optional ? "opacity-70" : ""}>{r.label}</span>
            </li>
          ))}
          <li className="font-medium text-navy pt-1">Total: {total} rakaat</li>
        </ul>
      )}
    </article>
  );
}
