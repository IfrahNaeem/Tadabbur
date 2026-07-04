"use client";

import { useState } from "react";
import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import { ChevronDown, ChevronUp, Globe, MoreVertical, Sparkles } from "lucide-react";
import { format } from "date-fns";
import type { TadabburNote } from "@/types";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import Modal from "@/components/ui/Modal";
import { cn } from "@/lib/utils";

export type ReflectionCardProps = {
  note: TadabburNote;
  onEdit: (note: TadabburNote) => void;
  onToggleShare: (note: TadabburNote) => Promise<void>;
  onDelete: (note: TadabburNote) => Promise<void>;
};

export default function ReflectionCard({
  note,
  onEdit,
  onToggleShare,
  onDelete,
}: ReflectionCardProps) {
  const [claudeOpen, setClaudeOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const handleToggleShare = async () => {
    setBusy(true);
    try {
      await onToggleShare(note);
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    setBusy(true);
    try {
      await onDelete(note);
      setDeleteOpen(false);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <li
        className={cn(
          "relative rounded-xl bg-cream p-4 space-y-3 border",
          note.is_shared ? "border-emerald-400/50" : "border-transparent"
        )}
      >
        {note.is_shared && (
          <span
            className="absolute left-0 top-4 bottom-4 w-1 rounded-full bg-emerald-500"
            aria-hidden
          />
        )}

        <div className="flex items-start justify-between gap-3 pl-2">
          <div className="flex items-center gap-2 flex-wrap">
            <Badge variant="gold">{note.tag}</Badge>
            {note.is_shared && (
              <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                Shared
              </span>
            )}
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <time className="text-xs text-navy-light">
              {format(new Date(note.created_at), "MMM d, yyyy")}
            </time>
            <DropdownMenu.Root>
              <DropdownMenu.Trigger asChild>
                <button
                  type="button"
                  disabled={busy}
                  className="p-1.5 rounded-lg text-navy-light hover:bg-cream-dark hover:text-navy transition-colors disabled:opacity-50"
                  aria-label="Reflection options"
                >
                  <MoreVertical className="h-4 w-4" />
                </button>
              </DropdownMenu.Trigger>
              <DropdownMenu.Portal>
                <DropdownMenu.Content
                  align="end"
                  sideOffset={6}
                  className="z-50 min-w-[200px] rounded-xl border border-cream-dark bg-white p-1.5 shadow-lg"
                >
                  <DropdownMenu.Item
                    className="flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-sm text-navy outline-none hover:bg-cream focus:bg-cream"
                    onSelect={() => onEdit(note)}
                  >
                    ✏️ Edit reflection
                  </DropdownMenu.Item>
                  <DropdownMenu.Item
                    className="flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-sm text-navy outline-none hover:bg-cream focus:bg-cream"
                    onSelect={() => void handleToggleShare()}
                  >
                    🔁 {note.is_shared ? "Unshare" : "Share anonymously"}
                  </DropdownMenu.Item>
                  <DropdownMenu.Separator className="my-1 h-px bg-cream-dark" />
                  <DropdownMenu.Item
                    className="flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-sm text-red-600 outline-none hover:bg-red-50 focus:bg-red-50"
                    onSelect={() => setDeleteOpen(true)}
                  >
                    🗑️ Delete reflection
                  </DropdownMenu.Item>
                </DropdownMenu.Content>
              </DropdownMenu.Portal>
            </DropdownMenu.Root>
          </div>
        </div>

        <p className="text-sm text-navy leading-relaxed pl-2">{note.content}</p>

        {note.is_shared && (
          <p className="text-xs font-medium text-emerald-700 flex items-center gap-1.5 pl-2">
            <Globe className="h-3.5 w-3.5" />
            Shared with Ummah
          </p>
        )}

        {note.claude_response && (
          <div className="pl-2 border-t border-cream-dark pt-2">
            <button
              type="button"
              onClick={() => setClaudeOpen((open) => !open)}
              className="flex w-full items-center justify-between text-xs font-semibold text-gold-dark"
            >
              <span className="inline-flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5" />
                Claude&apos;s insight
              </span>
              {claudeOpen ? (
                <ChevronUp className="h-4 w-4" />
              ) : (
                <ChevronDown className="h-4 w-4" />
              )}
            </button>
            {claudeOpen && (
              <p className="mt-2 text-xs text-navy-light leading-relaxed whitespace-pre-wrap">
                {note.claude_response}
              </p>
            )}
          </div>
        )}
      </li>

      <Modal open={deleteOpen} onOpenChange={setDeleteOpen} title="Delete reflection">
        <p className="text-sm text-navy-light mb-6">
          Are you sure you want to delete this reflection? This cannot be undone.
        </p>
        <div className="flex gap-3 justify-end">
          <Button variant="ghost" onClick={() => setDeleteOpen(false)} disabled={busy}>
            Cancel
          </Button>
          <Button
            variant="primary"
            className="bg-red-600 hover:bg-red-700"
            onClick={() => void handleDelete()}
            disabled={busy}
          >
            Delete
          </Button>
        </div>
      </Modal>
    </>
  );
}
