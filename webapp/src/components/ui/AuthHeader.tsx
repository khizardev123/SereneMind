"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

type AuthHeaderProps = {
  ctaHref?: string;
  ctaLabel?: string;
};

const PUBLIC_LINKS = [
  { href: "/", label: "Home" },
  { href: "/about", label: "About" },
  { href: "/docs", label: "Documentation" },
  { href: "/privacy", label: "Privacy Policy" },
] as const;

export function AuthHeader({
  ctaHref = "/signup",
  ctaLabel = "Get started",
}: AuthHeaderProps) {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-40 border-b border-border/80 bg-navbar backdrop-blur-xl">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-6 py-4">
        <Link
          href="/"
          className="font-serif text-xl tracking-tight text-foreground transition-colors hover:text-primary"
        >
          SereneMind
        </Link>
        <div className="flex items-center gap-3 sm:gap-4">
          <nav className="hidden items-center gap-4 md:flex">
            {PUBLIC_LINKS.map((item) => {
              const active =
                item.href === "/"
                  ? pathname === "/"
                  : Boolean(pathname?.startsWith(item.href));
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={active ? "nav-link-active" : "nav-link"}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
          <Link
            href="/docs"
            className={`md:hidden ${pathname?.startsWith("/docs") ? "nav-link-active" : "nav-link"}`}
          >
            Docs
          </Link>
          <Link href={ctaHref} className="btn-primary px-5 py-2.5 text-sm">
            {ctaLabel}
          </Link>
        </div>
      </div>
    </header>
  );
}
