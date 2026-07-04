"use client";

import { X } from "lucide-react";

const STORAGE_KEY = "tadabbur:announcement-dismissed";

type AnnouncementBarProps = {
  onDismiss: () => void;
};

export function isAnnouncementDismissed(): boolean {
  if (typeof window === "undefined") return true;
  return localStorage.getItem(STORAGE_KEY) === "true";
}

export function dismissAnnouncement(): void {
  localStorage.setItem(STORAGE_KEY, "true");
}

export default function AnnouncementBar({ onDismiss }: AnnouncementBarProps) {
  return (
    <div className="fixed top-0 inset-x-0 z-[60] h-8 bg-gold flex items-center justify-center px-10">
      <p className="text-xs sm:text-sm font-medium text-navy text-center truncate">
        ✨ Join thousands of Muslims deepening their Quran connection
      </p>
      <button
        type="button"
        onClick={onDismiss}
        className="absolute right-2 sm:right-4 p-1 rounded text-navy/70 hover:text-navy hover:bg-navy/10 transition-colors"
        aria-label="Dismiss announcement"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}

export const ANNOUNCEMENT_HEIGHT_PX = 32;
