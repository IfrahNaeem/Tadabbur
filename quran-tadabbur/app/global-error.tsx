"use client";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body style={{ margin: 0, fontFamily: "system-ui, sans-serif", background: "#1B2A4A", color: "#F5F0E8" }}>
        <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "2rem", textAlign: "center" }}>
          <h2 style={{ fontSize: "1.25rem", marginBottom: "0.5rem" }}>Something went wrong</h2>
          <p style={{ opacity: 0.7, marginBottom: "1.5rem", maxWidth: "28rem" }}>{error.message}</p>
          <button
            type="button"
            onClick={reset}
            style={{ background: "#C9A84C", color: "#0F1A2E", border: "none", borderRadius: "0.5rem", padding: "0.625rem 1.25rem", fontWeight: 600, cursor: "pointer" }}
          >
            Try again
          </button>
        </div>
      </body>
    </html>
  );
}
