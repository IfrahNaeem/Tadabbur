"use client";

import { useState } from "react";
import Button from "@/components/ui/Button";
import { useQazaDailyTarget } from "@/hooks/useNamazSettings";
import {
  PRAYER_META,
  PRAYER_NAMES,
  daysToClearDebt,
  type PrayerName,
} from "@/lib/namaz";
import {
  addQazaDebtBulk,
  createBrowserSupabaseClient,
  makeUpQazaPrayer,
} from "@/lib/supabase";
import type { QazaDebt } from "@/types";

type QazaTabProps = {
  userId: string;
  initialDebt: QazaDebt[];
  onDebtChange: (debt: QazaDebt[]) => void;
};

export default function QazaTab({ userId, initialDebt, onDebtChange }: QazaTabProps) {
  const [debt, setDebt] = useState(initialDebt);
  const { target, updateTarget } = useQazaDailyTarget();
  const [customTarget, setCustomTarget] = useState("");
  const [amounts, setAmounts] = useState<Record<PrayerName, number>>({
    Fajr: 0,
    Zuhr: 0,
    Asr: 0,
    Maghrib: 0,
    Isha: 0,
  });
  const [saving, setSaving] = useState(false);

  const totalRemaining = debt.reduce((s, d) => s + d.remaining, 0);
  const maxRemaining = Math.max(...debt.map((d) => d.total_missed), 1);
  const daysLeft = daysToClearDebt(totalRemaining, target);

  const refreshDebt = async () => {
    const supabase = createBrowserSupabaseClient();
    const { getQazaDebt } = await import("@/lib/supabase");
    const rows = await getQazaDebt(supabase, userId);
    setDebt(rows);
    onDebtChange(rows);
  };

  const handleAddDebt = async () => {
    setSaving(true);
    try {
      const supabase = createBrowserSupabaseClient();
      const rows = await addQazaDebtBulk(supabase, userId, amounts);
      setDebt(rows);
      onDebtChange(rows);
      setAmounts({ Fajr: 0, Zuhr: 0, Asr: 0, Maghrib: 0, Isha: 0 });
    } finally {
      setSaving(false);
    }
  };

  const handleMakeUp = async (name: PrayerName) => {
    const row = debt.find((d) => d.prayer_name === name);
    if (!row || row.remaining <= 0) return;
    setSaving(true);
    try {
      const supabase = createBrowserSupabaseClient();
      await makeUpQazaPrayer(supabase, userId, name);
      await refreshDebt();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-cream-dark bg-white p-4">
        <h2 className="font-semibold text-navy mb-4">Your Qaza Debt</h2>
        <ul className="space-y-3">
          {debt.map((row) => {
            const name = row.prayer_name as PrayerName;
            const meta = PRAYER_META[name];
            const pct = maxRemaining > 0 ? (row.remaining / maxRemaining) * 100 : 0;
            return (
              <li key={row.id}>
                <div className="flex justify-between text-sm mb-1">
                  <span>
                    {meta.emoji} {name}
                  </span>
                  <span className="text-navy-light">{row.remaining} remaining</span>
                </div>
                <div className="h-2 rounded-full bg-cream-dark overflow-hidden">
                  <div
                    className="h-full bg-amber-500 rounded-full"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </li>
            );
          })}
        </ul>
        <p className="text-center font-semibold text-navy mt-4">
          Total: {totalRemaining} prayers remaining
        </p>
      </section>

      <section className="rounded-xl border border-cream-dark bg-white p-4 space-y-3">
        <h3 className="font-semibold text-navy text-sm">Add past missed prayers</h3>
        <p className="text-xs text-navy-light">I have missed prayers in the past</p>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {PRAYER_NAMES.map((name) => (
            <label key={name} className="space-y-1">
              <span className="text-xs text-navy-light">{name}</span>
              <input
                type="number"
                min={0}
                className="w-full rounded-lg border border-cream-dark px-2 py-1.5 text-navy"
                value={amounts[name] || ""}
                onChange={(e) =>
                  setAmounts((a) => ({ ...a, [name]: Number(e.target.value) || 0 }))
                }
              />
            </label>
          ))}
        </div>
        <Button size="sm" disabled={saving} onClick={() => void handleAddDebt()}>
          Add to my qaza debt
        </Button>
      </section>

      <section className="rounded-xl border border-cream-dark bg-white p-4 space-y-3">
        <h3 className="font-semibold text-navy text-sm">Make up qaza today</h3>
        <p className="text-xs text-navy-light">How many qaza prayers will you make up today?</p>
        <div className="flex flex-wrap gap-2">
          {[1, 2, 5].map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => updateTarget(n)}
              className={`rounded-full px-3 py-1 text-sm border ${
                target === n ? "border-gold bg-gold/10 text-navy" : "border-cream-dark text-navy-light"
              }`}
            >
              {n}
            </button>
          ))}
          <input
            type="number"
            min={1}
            placeholder="Custom"
            className="w-20 rounded-full border border-cream-dark px-2 py-1 text-sm text-center"
            value={customTarget}
            onChange={(e) => setCustomTarget(e.target.value)}
            onBlur={() => {
              const n = Number(customTarget);
              if (n > 0) updateTarget(n);
            }}
          />
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {PRAYER_NAMES.map((name) => {
            const row = debt.find((d) => d.prayer_name === name);
            return (
              <Button
                key={name}
                size="sm"
                variant="ghost"
                disabled={saving || !row?.remaining}
                onClick={() => void handleMakeUp(name)}
                className="border border-cream-dark"
              >
                Make up {name}
              </Button>
            );
          })}
        </div>
      </section>

      <section className="rounded-xl border border-gold/30 bg-gold/5 p-4 text-sm text-navy-light space-y-2">
        <p className="font-semibold text-navy">Qaza strategy guide</p>
        <p>
          Scholars recommend: pray each Qaza prayer alongside its current time prayer. For
          example — before Fajr, pray one Qaza Fajr; before Zuhr, pray one Qaza Zuhr. This way
          you make up 5 Qaza prayers daily alongside your 5 daily prayers.
        </p>
        {daysLeft !== null && totalRemaining > 0 && (
          <p className="font-medium text-navy pt-2">
            At your current pace you will clear your Qaza debt in {daysLeft} days inshAllah 🤲
          </p>
        )}
        {totalRemaining === 0 && (
          <p className="font-medium text-emerald-700 pt-2">No qaza debt — alhamdulillah! 🤲</p>
        )}
      </section>
    </div>
  );
}
