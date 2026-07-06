"use client";

import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import Modal from "@/components/ui/Modal";
import Button from "@/components/ui/Button";
import type { Surah, SurahTrackFrequency } from "@/types";
import { cn } from "@/lib/utils";

type AddCustomSurahModalProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  surahs: Surah[];
  existingSurahNums: number[];
  onAdd: (surah: Surah, frequency: SurahTrackFrequency) => Promise<void>;
};

const FREQUENCIES: { id: SurahTrackFrequency; label: string }[] = [
  { id: "daily", label: "Daily" },
  { id: "weekly", label: "Weekly" },
  { id: "friday", label: "Every Friday" },
];

export default function AddCustomSurahModal({
  open,
  onOpenChange,
  surahs,
  existingSurahNums,
  onAdd,
}: AddCustomSurahModalProps) {
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<Surah | null>(null);
  const [frequency, setFrequency] = useState<SurahTrackFrequency>("daily");
  const [saving, setSaving] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return surahs.filter((s) => {
      if (existingSurahNums.includes(s.number)) return false;
      if (!q) return true;
      return (
        s.englishName.toLowerCase().includes(q) ||
        s.name.includes(query.trim()) ||
        String(s.number).includes(q)
      );
    });
  }, [surahs, query, existingSurahNums]);

  const handleAdd = async () => {
    if (!selected) return;
    setSaving(true);
    try {
      await onAdd(selected, frequency);
      onOpenChange(false);
      setSelected(null);
      setQuery("");
      setFrequency("daily");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title="Add Surah to Track"
      className="max-w-lg max-h-[85vh] overflow-hidden flex flex-col"
    >
      <div className="space-y-4">
        <p className="text-sm text-navy-light">Pick any Surah and how often you want to read it.</p>

        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-navy-light" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search surahs…"
            className="w-full rounded-xl border border-cream-dark bg-white py-2.5 pl-10 pr-4 text-sm text-navy focus:outline-none focus:ring-2 focus:ring-gold/40"
          />
        </div>

        <ul className="max-h-40 overflow-y-auto space-y-1">
          {filtered.slice(0, 20).map((surah) => (
            <li key={surah.number}>
              <button
                type="button"
                onClick={() => setSelected(surah)}
                className={cn(
                  "w-full flex items-center gap-2 rounded-lg px-3 py-2 text-left text-sm hover:bg-cream",
                  selected?.number === surah.number && "bg-cream ring-1 ring-gold/40"
                )}
              >
                <span className="font-bold text-navy w-6">{surah.number}</span>
                <span className="text-navy">{surah.englishName}</span>
                <span className="text-navy-light ml-auto">{surah.numberOfAyahs} ayahs</span>
              </button>
            </li>
          ))}
        </ul>

        <div>
          <p className="text-sm font-medium text-navy mb-2">Frequency</p>
          <div className="flex flex-wrap gap-2">
            {FREQUENCIES.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFrequency(f.id)}
                className={cn(
                  "px-3 py-1.5 rounded-lg text-sm border transition-colors",
                  frequency === f.id
                    ? "bg-navy text-cream border-navy"
                    : "border-cream-dark text-navy hover:bg-cream"
                )}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        <Button
          type="button"
          variant="primary"
          className="w-full"
          disabled={!selected || saving}
          onClick={() => void handleAdd()}
        >
          {saving ? "Adding…" : "Add to tracker"}
        </Button>
      </div>
    </Modal>
  );
}
