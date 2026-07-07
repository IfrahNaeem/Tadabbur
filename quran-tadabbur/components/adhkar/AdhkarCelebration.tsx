"use client";

import { AnimatePresence, motion } from "framer-motion";
import type { AdhkarTab } from "@/lib/adhkar";

type AdhkarCelebrationProps = {
  open: boolean;
  tab: AdhkarTab;
  streak: number;
  onClose: () => void;
};

export default function AdhkarCelebration({
  open,
  tab,
  streak,
  onClose,
}: AdhkarCelebrationProps) {
  const label = tab === "morning" ? "Morning Adhkar" : "Evening Adhkar";

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[80] flex items-center justify-center bg-navy/60 backdrop-blur-sm px-4"
          onClick={onClose}
        >
          <motion.div
            initial={{ scale: 0.85, opacity: 0, y: 20 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.9, opacity: 0 }}
            transition={{ type: "spring", damping: 20, stiffness: 300 }}
            className="max-w-sm w-full rounded-2xl bg-white border-2 border-gold shadow-2xl p-8 text-center"
            onClick={(e) => e.stopPropagation()}
          >
            <p className="text-4xl mb-3">🌟</p>
            <h2 className="text-2xl font-bold text-navy">MashaAllah!</h2>
            <p className="text-lg text-gold-dark font-semibold mt-2">{label} Complete!</p>
            <p className="text-navy-light mt-3">
              Streak: <span className="font-bold text-navy">{streak} days</span> 🔥
            </p>
            <button
              type="button"
              onClick={onClose}
              className="mt-6 w-full rounded-xl bg-gold px-4 py-3 text-sm font-semibold text-navy hover:bg-gold-light transition-colors"
            >
              Alhamdulillah
            </button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
