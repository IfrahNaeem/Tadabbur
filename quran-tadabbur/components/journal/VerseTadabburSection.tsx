"use client";

import { useEffect, useState } from "react";
import TadabburEditor from "@/components/journal/TadabburEditor";
import { getAyahTranslation } from "@/lib/alquran";
import { getCurrentUser, getNotesByVerse } from "@/lib/supabase";
import type { TadabburNote } from "@/types";
import { Loader2 } from "lucide-react";

interface VerseTadabburSectionProps {
  surahNum: number;
  ayahNum: number;
}

export default function VerseTadabburSection({
  surahNum,
  ayahNum,
}: VerseTadabburSectionProps) {
  const [ayahTranslation, setAyahTranslation] = useState("");
  const [existingNote, setExistingNote] = useState<TadabburNote | undefined>();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      setLoading(true);
      try {
        const [translation, user] = await Promise.all([
          getAyahTranslation(surahNum, ayahNum, "sahih"),
          getCurrentUser(),
        ]);
        setAyahTranslation(translation);

        if (user) {
          const notes = await getNotesByVerse(user.id, surahNum, ayahNum);
          setExistingNote(notes[0]);
        }
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [surahNum, ayahNum]);

  if (loading) {
    return (
      <div className="flex items-center justify-center gap-2 py-8 text-navy-light">
        <Loader2 className="h-5 w-5 animate-spin text-gold" />
        <span className="text-sm">Loading reflection editor...</span>
      </div>
    );
  }

  return (
    <TadabburEditor
      surahNum={surahNum}
      ayahNum={ayahNum}
      ayahTranslation={ayahTranslation}
      existingNote={existingNote}
      onSave={() => {}}
      onClose={() => {}}
    />
  );
}
