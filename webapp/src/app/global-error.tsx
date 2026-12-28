"use client";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          fontFamily: "Georgia, 'Times New Roman', serif",
          background: "#0F172A",
          color: "#F1F5F9",
        }}
      >
        <div
          style={{
            minHeight: "100vh",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            padding: "2rem",
            textAlign: "center",
            backgroundImage:
              "radial-gradient(ellipse 80% 50% at 50% -20%, rgba(79,70,229,0.22), transparent)",
          }}
        >
          <div
            style={{
              maxWidth: "26rem",
              width: "100%",
              padding: "2rem",
              borderRadius: "1.25rem",
              border: "1px solid #334155",
              background: "rgba(30,41,59,0.9)",
              boxShadow: "0 10px 28px -14px rgba(79,70,229,0.28)",
            }}
          >
            <h1
              style={{
                fontSize: "1.5rem",
                margin: "0 0 0.75rem",
                fontWeight: 400,
                letterSpacing: "-0.02em",
              }}
            >
              Something went wrong
            </h1>
            <p
              style={{
                color: "#94A3B8",
                margin: "0 0 1.75rem",
                fontFamily: "system-ui, sans-serif",
                fontSize: "0.95rem",
                lineHeight: 1.6,
              }}
            >
              A critical error occurred. Please try again.
            </p>
            <button
              type="button"
              onClick={() => reset()}
              style={{
                padding: "0.75rem 1.5rem",
                borderRadius: "1rem",
                border: "none",
                background: "linear-gradient(135deg, #4F46E5 0%, #7C3AED 100%)",
                color: "#fff",
                cursor: "pointer",
                fontSize: "0.9rem",
                fontFamily: "system-ui, sans-serif",
                fontWeight: 500,
              }}
            >
              Try again
            </button>
          </div>
        </div>
      </body>
    </html>
  );
}
