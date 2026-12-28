import Link from "next/link";

const FOOTER_LINKS = [
  { href: "/", label: "Home" },
  { href: "/about", label: "About" },
  { href: "/docs", label: "Documentation" },
  { href: "/privacy", label: "Privacy Policy" },
] as const;

type AppFooterProps = {
  compact?: boolean;
  maxWidth?: "3xl" | "4xl" | "5xl";
  className?: string;
};

export function AppFooter({
  compact = false,
  maxWidth = "4xl",
  className = "",
}: AppFooterProps) {
  const maxW =
    maxWidth === "3xl" ? "max-w-3xl" : maxWidth === "5xl" ? "max-w-5xl" : "max-w-4xl";

  if (compact) {
    return (
      <footer
        className={`flex-shrink-0 border-t border-border/60 bg-navbar/70 px-4 py-2 backdrop-blur-md ${className}`}
      >
        <div
          className={`mx-auto flex ${maxW} flex-wrap items-center justify-between gap-x-4 gap-y-1 text-[10px] text-foreground-secondary`}
        >
          <p>
            <span className="text-foreground/80">SereneMind AI v1.0</span>
          </p>
          <nav className="flex flex-wrap items-center gap-3">
            {FOOTER_LINKS.map((item) => (
              <Link key={item.href} href={item.href} className="nav-link text-[10px]">
                {item.label === "Documentation" ? "Docs" : item.label}
              </Link>
            ))}
          </nav>
        </div>
      </footer>
    );
  }

  return (
    <footer className={`border-t border-border/80 bg-footer/80 ${className}`}>
      <div
        className={`mx-auto flex ${maxW} flex-col gap-4 px-6 py-6 text-xs text-foreground-secondary md:flex-row md:items-center md:justify-between`}
      >
        <div className="space-y-1">
          <p className="font-medium text-foreground/85">SereneMind AI v1.0</p>
          <p>Developed by Muhammad Khizar Arif</p>
          <p className="text-[11px] opacity-80">
            Research in AI-assisted Mental Health Support
          </p>
        </div>
        <div className="flex flex-col gap-3 md:items-end">
          <nav className="flex flex-wrap items-center gap-x-4 gap-y-2">
            {FOOTER_LINKS.map((item) => (
              <Link key={item.href} href={item.href} className="nav-link text-xs">
                {item.label}
              </Link>
            ))}
          </nav>
          <p className="max-w-xs text-[11px] leading-relaxed md:text-right">
            Supportive conversations for emotional wellbeing — not a substitute
            for professional care.
          </p>
        </div>
      </div>
    </footer>
  );
}
