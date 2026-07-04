"use client";

import { useEffect } from "react";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="min-h-[50vh] flex flex-col items-center justify-center px-6 text-center">
      <h2 className="text-xl font-semibold text-navy mb-2">Something went wrong</h2>
      <p className="text-navy-light text-sm mb-6 max-w-md">{error.message}</p>
      <button
        type="button"
        onClick={reset}
        className="rounded-lg bg-gold px-5 py-2.5 text-sm font-semibold text-navy hover:bg-gold-dark transition-colors"
      >
        Try again
      </button>
    </div>
  );
}
