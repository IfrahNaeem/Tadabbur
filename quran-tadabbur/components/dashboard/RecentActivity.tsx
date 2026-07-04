"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, PenLine } from "lucide-react";
import { format } from "date-fns";
import type { TadabburNote } from "@/types";
import Badge from "@/components/ui/Badge";

interface RecentActivityProps {
  notes: TadabburNote[];
}

function previewNote(content: string, max = 100) {
  const trimmed = content.trim();
  if (trimmed.length <= max) return trimmed;
  return `${trimmed.slice(0, max).trim()}…`;
}

export default function RecentActivity({ notes }: RecentActivityProps) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, delay: 0.15, ease: "easeOut" }}
      className="space-y-4"
    >
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-navy">Recent reflections</h2>
        <Link
          href="/journal"
          className="inline-flex items-center gap-1 text-sm font-medium text-gold-dark hover:text-gold transition-colors"
        >
          View all reflections
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      {notes.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-cream-dark bg-white/60 p-8 text-center">
          <PenLine className="h-10 w-10 text-navy-light/40 mx-auto mb-3" />
          <p className="text-sm text-navy-light">
            No reflections yet. Open today&apos;s verse and write your first tadabbur.
          </p>
          <Link
            href="/journal"
            className="inline-block mt-4 text-sm font-medium text-gold-dark hover:underline"
          >
            Go to journal
          </Link>
        </div>
      ) : (
        <ul className="space-y-3">
          {notes.map((note, index) => (
            <motion.li
              key={note.id}
              initial={{ opacity: 0, x: -12 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.35, delay: index * 0.06 }}
            >
              <Link
                href={`/verse/${note.surah_num}/${note.ayah_num}`}
                className="block rounded-xl border border-cream-dark bg-white p-4 hover:border-gold/40 hover:shadow-md transition-all"
              >
                <div className="flex items-center justify-between gap-2 mb-2">
                  <Badge variant="gold">
                    {note.surah_num}:{note.ayah_num}
                  </Badge>
                  <time className="text-xs text-navy-light">
                    {format(new Date(note.created_at), "MMM d, yyyy")}
                  </time>
                </div>
                <p className="text-sm text-navy leading-relaxed line-clamp-2">
                  {previewNote(note.content)}
                </p>
              </Link>
            </motion.li>
          ))}
        </ul>
      )}
    </motion.section>
  );
}
