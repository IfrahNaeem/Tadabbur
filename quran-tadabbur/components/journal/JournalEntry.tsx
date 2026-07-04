"use client";

import type { TadabburNote } from "@/types";
import Card from "@/components/ui/Card";
import Badge from "@/components/ui/Badge";
import { format } from "date-fns";
import Link from "next/link";

interface JournalEntryCardProps {
  entry: TadabburNote;
}

export default function JournalEntryCard({ entry }: JournalEntryCardProps) {
  return (
    <Card variant="elevated" className="space-y-3">
      <div className="flex items-center justify-between">
        <Link href={`/verse/${entry.surah_num}/${entry.ayah_num}`}>
          <Badge variant="gold" className="cursor-pointer hover:bg-gold/30">
            {entry.surah_num}:{entry.ayah_num}
          </Badge>
        </Link>
        <div className="flex items-center gap-2">
          <Badge variant="navy">{entry.tag}</Badge>
          <time className="text-xs text-navy-light">
            {format(new Date(entry.created_at), "MMM d, yyyy")}
          </time>
        </div>
      </div>
      <p className="text-navy leading-relaxed line-clamp-4">{entry.content}</p>
    </Card>
  );
}
