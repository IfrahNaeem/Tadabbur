"use client";

import { useRef, useState } from "react";
import { motion } from "framer-motion";
import { Check, ChevronDown, ChevronUp } from "lucide-react";
import { cn } from "@/lib/utils";
import type { AdhkarDisplayOptions } from "@/lib/adhkar";
import type { DuaWithProgress } from "@/types";

type DuaCardProps = {
  dua: DuaWithProgress;
  index: number;
  total: number;
  display: AdhkarDisplayOptions;
  onIncrement: (duaId: string, repeatCount: number) => void;
  onSetCount: (duaId: string, count: number, repeatCount: number) => void;
  onToggleComplete: (duaId: string, repeatCount: number, completed: boolean) => void;
  onMarkRead: (duaId: string, repeatCount: number) => void;
};

function RepButtons({
  repeatCount,
  currentCount,
  completed,
  onSetCount,
}: {
  repeatCount: number;
  currentCount: number;
  completed: boolean;
  onSetCount: (count: number) => void;
}) {
  return (
    <div className="flex items-center gap-2 flex-wrap">
      <span className="text-xs text-navy-light">
        Recite {repeatCount} time{repeatCount > 1 ? "s" : ""}:
      </span>
      <div className="flex gap-1.5">
        {Array.from({ length: repeatCount }).map((_, i) => {
          const num = i + 1;
          const tapped = completed || currentCount >= num;
          return (
            <button
              key={num}
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onSetCount(num);
              }}
              className={cn(
                "h-8 w-8 rounded-full text-xs font-bold border transition-all",
                tapped
                  ? "bg-gold text-navy border-gold shadow-sm"
                  : "bg-white text-navy-light border-cream-dark hover:border-gold/50"
              )}
            >
              {num}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function CounterButton({
  currentCount,
  repeatCount,
  completed,
  onIncrement,
}: {
  currentCount: number;
  repeatCount: number;
  completed: boolean;
  onIncrement: () => void;
}) {
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        if (!completed) onIncrement();
      }}
      className={cn(
        "rounded-xl px-4 py-2 text-sm font-semibold border transition-all",
        completed
          ? "bg-green-50 text-green-700 border-green-200"
          : "bg-white text-navy border-gold/40 hover:bg-gold/10 hover:border-gold"
      )}
    >
      {completed ? `✓ ${repeatCount} / ${repeatCount}` : `${currentCount} / ${repeatCount}`} — tap
      to increment
    </button>
  );
}

export default function DuaCard({
  dua,
  index,
  total,
  display,
  onIncrement,
  onSetCount,
  onToggleComplete,
  onMarkRead,
}: DuaCardProps) {
  const [expanded, setExpanded] = useState(false);
  const [flash, setFlash] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const progress = dua.progress;
  const completed = progress?.completed ?? false;
  const currentCount = progress?.current_count ?? 0;
  const { repeat_count: repeatCount } = dua;

  const handleMarkRead = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!completed) {
      setFlash(true);
      setTimeout(() => setFlash(false), 600);
    }
    onMarkRead(dua.id, repeatCount);
  };

  const showRepButtons = repeatCount > 1 && repeatCount <= 10;
  const showCounter = repeatCount > 10;

  return (
    <motion.article
      layout
      animate={flash ? { boxShadow: "0 0 0 2px rgba(34,197,94,0.4)" } : { boxShadow: "none" }}
      className={cn(
        "relative rounded-2xl border bg-white shadow-sm overflow-hidden transition-colors",
        completed ? "border-l-4 border-l-green-500 border-cream-dark" : "border-cream-dark",
        flash && "bg-green-50/40"
      )}
    >
      <div
        role="button"
        tabIndex={0}
        onClick={() => setExpanded((v) => !v)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            setExpanded((v) => !v);
          }
        }}
        className="w-full text-left p-5 space-y-3 cursor-pointer"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-navy-light">
            {completed ? (
              <span className="text-green-600 font-semibold">✅</span>
            ) : currentCount > 0 ? (
              <span>🔄</span>
            ) : (
              <span>○</span>
            )}
            <span>
              {index + 1} of {total}
            </span>
          </div>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleComplete(dua.id, repeatCount, completed);
            }}
            className={cn(
              "shrink-0 h-7 w-7 rounded-full border flex items-center justify-center transition-colors",
              completed
                ? "bg-green-500 border-green-500 text-white"
                : "border-cream-dark text-navy-light hover:border-gold"
            )}
            aria-label={completed ? "Mark incomplete" : "Mark complete"}
          >
            {completed ? <Check className="h-4 w-4" /> : null}
          </button>
        </div>

        <div>
          <h3 className="text-base font-semibold text-navy">{dua.title}</h3>
          {dua.title_urdu && (
            <p className="font-urdu text-sm text-navy-light mt-0.5" dir="rtl">
              {dua.title_urdu}
            </p>
          )}
        </div>

        {display.arabic && (
          <p
            className={cn(
              "font-arabic text-navy leading-loose text-right",
              expanded ? "text-2xl" : "text-xl"
            )}
            dir="rtl"
            lang="ar"
          >
            {dua.arabic}
          </p>
        )}

        {display.translation && dua.transliteration && (
          <p className="text-sm italic text-navy-light">{dua.transliteration}</p>
        )}

        {display.translation && dua.translation_english && (
          <p className="text-sm text-navy leading-relaxed">
            &ldquo;{dua.translation_english}&rdquo;
          </p>
        )}

        {display.urdu && dua.translation_urdu && (
          <p className="font-urdu text-sm text-navy-light leading-loose" dir="rtl">
            {dua.translation_urdu}
          </p>
        )}

        {!expanded && (
          <div className="flex items-center justify-between text-xs text-navy-light pt-1">
            <span>
              Recite: {repeatCount} time{repeatCount > 1 ? "s" : ""}
            </span>
            {dua.source && <span>Source: {dua.source}</span>}
          </div>
        )}

        {expanded ? (
          <ChevronUp className="h-4 w-4 text-navy-light mx-auto" />
        ) : (
          <ChevronDown className="h-4 w-4 text-navy-light mx-auto" />
        )}
      </div>

      {expanded && (
        <div className="px-5 pb-5 space-y-4 border-t border-cream-dark pt-4">
          {dua.benefits && (
            <div className="rounded-xl bg-gold/10 border border-gold/20 p-4 space-y-2">
              <p className="text-sm font-semibold text-navy">💡 Benefits & Virtues</p>
              <p className="text-sm text-navy-light leading-relaxed">{dua.benefits}</p>
              {dua.benefits_urdu && (
                <p className="font-urdu text-sm text-navy-light leading-loose" dir="rtl">
                  {dua.benefits_urdu}
                </p>
              )}
              {dua.source && (
                <p className="text-xs text-gold-dark font-medium">— {dua.source}</p>
              )}
            </div>
          )}

          {display.audio && dua.audio_url && (
            <audio ref={audioRef} controls src={dua.audio_url} className="w-full h-9" />
          )}

          {showRepButtons && (
            <RepButtons
              repeatCount={repeatCount}
              currentCount={currentCount}
              completed={completed}
              onSetCount={(count) => onSetCount(dua.id, count, repeatCount)}
            />
          )}

          {showCounter && (
            <CounterButton
              currentCount={currentCount}
              repeatCount={repeatCount}
              completed={completed}
              onIncrement={() => onIncrement(dua.id, repeatCount)}
            />
          )}

          {!showRepButtons && !showCounter && repeatCount === 1 && (
            <p className="text-xs text-navy-light">Recite once</p>
          )}

          <button
            type="button"
            onClick={handleMarkRead}
            disabled={completed}
            className={cn(
              "w-full rounded-xl py-2.5 text-sm font-semibold transition-colors",
              completed
                ? "bg-green-50 text-green-700 cursor-default"
                : "bg-gold text-navy hover:bg-gold-light"
            )}
          >
            {completed ? "✓ Completed" : "✓ Mark as Read"}
          </button>
        </div>
      )}

      {!expanded && (
        <div className="px-5 pb-4 space-y-3">
          {dua.benefits && (
            <p className="text-xs text-navy-light line-clamp-2">💡 {dua.benefits}</p>
          )}

          {showRepButtons && (
            <RepButtons
              repeatCount={repeatCount}
              currentCount={currentCount}
              completed={completed}
              onSetCount={(count) => onSetCount(dua.id, count, repeatCount)}
            />
          )}

          {showCounter && (
            <CounterButton
              currentCount={currentCount}
              repeatCount={repeatCount}
              completed={completed}
              onIncrement={() => onIncrement(dua.id, repeatCount)}
            />
          )}

          <button
            type="button"
            onClick={handleMarkRead}
            disabled={completed}
            className={cn(
              "w-full rounded-xl py-2.5 text-sm font-semibold transition-colors",
              completed
                ? "bg-green-50 text-green-700 cursor-default"
                : "bg-gold/90 text-navy hover:bg-gold"
            )}
          >
            {completed ? "✓ Completed" : "✓ Mark as Read"}
          </button>
        </div>
      )}
    </motion.article>
  );
}
