"use client";

import { useState } from "react";
import Modal from "@/components/ui/Modal";
import Button from "@/components/ui/Button";
import { TARGET_OPTIONS } from "@/lib/tasbeeh";

export type CustomTasbeehForm = {
  name: string;
  arabic: string;
  transliteration: string;
  translation: string;
  target_count: number;
};

type AddTasbeehModalProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (form: CustomTasbeehForm) => Promise<void>;
};

export default function AddTasbeehModal({
  open,
  onOpenChange,
  onSubmit,
}: AddTasbeehModalProps) {
  const [form, setForm] = useState<CustomTasbeehForm>({
    name: "",
    arabic: "",
    transliteration: "",
    translation: "",
    target_count: 33,
  });
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.arabic.trim()) return;
    setSaving(true);
    try {
      await onSubmit(form);
      setForm({
        name: "",
        arabic: "",
        transliteration: "",
        translation: "",
        target_count: 33,
      });
      onOpenChange(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal open={open} onOpenChange={onOpenChange} title="Add Custom Tasbeeh">
      <form onSubmit={handleSubmit} className="space-y-4">
        <label className="block space-y-1">
          <span className="text-sm font-medium text-navy">Name</span>
          <input
            className="w-full rounded-lg border border-cream-dark bg-white px-3 py-2 text-navy"
            value={form.name}
            onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
            placeholder="e.g. Istighfar"
            required
          />
        </label>
        <label className="block space-y-1">
          <span className="text-sm font-medium text-navy">Arabic</span>
          <input
            className="w-full rounded-lg border border-cream-dark bg-white px-3 py-2 text-navy font-arabic text-xl text-right"
            dir="rtl"
            value={form.arabic}
            onChange={(e) => setForm((f) => ({ ...f, arabic: e.target.value }))}
            required
          />
        </label>
        <label className="block space-y-1">
          <span className="text-sm font-medium text-navy">Transliteration</span>
          <input
            className="w-full rounded-lg border border-cream-dark bg-white px-3 py-2 text-navy"
            value={form.transliteration}
            onChange={(e) => setForm((f) => ({ ...f, transliteration: e.target.value }))}
          />
        </label>
        <label className="block space-y-1">
          <span className="text-sm font-medium text-navy">Translation</span>
          <input
            className="w-full rounded-lg border border-cream-dark bg-white px-3 py-2 text-navy"
            value={form.translation}
            onChange={(e) => setForm((f) => ({ ...f, translation: e.target.value }))}
          />
        </label>
        <label className="block space-y-1">
          <span className="text-sm font-medium text-navy">Target count</span>
          <select
            className="w-full rounded-lg border border-cream-dark bg-white px-3 py-2 text-navy"
            value={form.target_count}
            onChange={(e) =>
              setForm((f) => ({ ...f, target_count: Number(e.target.value) }))
            }
          >
            {TARGET_OPTIONS.map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </label>
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="submit" disabled={saving}>
            {saving ? "Saving…" : "Add Tasbeeh"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
