"use client";

// Global error boundary — replaces the root layout when an error occurs there,
// so it must render its own <html> and <body>.
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body
        style={{
          display: "flex",
          minHeight: "100vh",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: "1rem",
          fontFamily: "system-ui, sans-serif",
          textAlign: "center",
          padding: "1.5rem",
        }}
      >
        <h1 style={{ fontSize: "1.25rem", fontWeight: 600 }}>
          Something went wrong
        </h1>
        <p style={{ color: "#71717a", maxWidth: "28rem", fontSize: "0.875rem" }}>
          A critical error occurred. Please try reloading the application.
        </p>
        <button
          onClick={reset}
          style={{
            borderRadius: "0.5rem",
            background: "linear-gradient(to right, #6366f1, #8b5cf6, #d946ef)",
            color: "white",
            padding: "0.5rem 1.25rem",
            fontSize: "0.875rem",
            border: "none",
            cursor: "pointer",
          }}
        >
          Reload
        </button>
        {error.digest && (
          <p style={{ color: "#a1a1aa", fontSize: "0.75rem" }}>
            Error ID: {error.digest}
          </p>
        )}
      </body>
    </html>
  );
}
