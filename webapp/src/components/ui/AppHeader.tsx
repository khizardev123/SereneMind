"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

type NavItem = {
  href: string;
  label: string;
};

type AppHeaderProps = {
  title?: string;
  subtitle?: string;
  maxWidth?: "3xl" | "4xl" | "5xl";
  nav?: NavItem[];
};

const defaultNav: NavItem[] = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/chat", label: "Chat" },
  { href: "/journal", label: "Journal" },
  { href: "/profile", label: "Profile" },
  { href: "/", label: "Home" },
  { href: "/about", label: "About" },
  { href: "/docs", label: "Documentation" },
  { href: "/privacy", label: "Privacy Policy" },
];

function ensureSiteLinks(nav: NavItem[]): NavItem[] {
  const links = [...nav];
  const required: NavItem[] = [
    { href: "/", label: "Home" },
    { href: "/about", label: "About" },
    { href: "/docs", label: "Documentation" },
    { href: "/privacy", label: "Privacy Policy" },
  ];
  for (const item of required) {
    if (!links.some((entry) => entry.href === item.href)) {
      links.push(item);
    }
  }
  return links;
}

export function AppHeader({
  title,
  subtitle,
  maxWidth = "4xl",
  nav = defaultNav,
}: AppHeaderProps) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const maxW =
    maxWidth === "3xl" ? "max-w-3xl" : maxWidth === "5xl" ? "max-w-5xl" : "max-w-4xl";

  const links = ensureSiteLinks(nav);

  return (
    <header className="sticky top-0 z-40 border-b border-border/80 bg-navbar backdrop-blur-xl">
      <div
        className={`mx-auto flex ${maxW} items-center justify-between gap-4 px-6 py-4`}
      >
        <div className="min-w-0">
          <Link
            href="/"
            className="font-serif text-xl tracking-tight text-foreground transition-colors hover:text-primary"
          >
            SereneMind
          </Link>
          {title && (
            <h1 className="mt-0.5 truncate font-serif text-base text-foreground-secondary md:text-lg">
              {title}
            </h1>
          )}
          {subtitle && (
            <p className="mt-0.5 text-xs text-foreground-secondary">{subtitle}</p>
          )}
        </div>

        <nav className="hidden items-center gap-6 md:flex">
          {links.map((item) => {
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

        <button
          type="button"
          className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-border bg-card text-foreground shadow-sm transition hover:bg-hover-bg md:hidden"
          aria-label={open ? "Close menu" : "Open menu"}
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
        >
          <span className="sr-only">Menu</span>
          <span className="flex flex-col gap-1.5">
            <span
              className={`block h-0.5 w-4 rounded-full bg-foreground transition ${open ? "translate-y-2 rotate-45" : ""}`}
            />
            <span
              className={`block h-0.5 w-4 rounded-full bg-foreground transition ${open ? "opacity-0" : ""}`}
            />
            <span
              className={`block h-0.5 w-4 rounded-full bg-foreground transition ${open ? "-translate-y-2 -rotate-45" : ""}`}
            />
          </span>
        </button>
      </div>

      {open && (
        <div className="border-t border-border/80 bg-card/95 px-6 py-3 backdrop-blur-xl md:hidden">
          <nav className="mx-auto flex max-w-4xl flex-col gap-1">
            {links.map((item) => {
              const active =
                item.href === "/"
                  ? pathname === "/"
                  : Boolean(pathname?.startsWith(item.href));
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setOpen(false)}
                  className={`rounded-xl px-3 py-2.5 text-sm transition ${
                    active
                      ? "bg-hover-bg font-medium text-foreground"
                      : "text-foreground-secondary hover:bg-background-secondary hover:text-foreground"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>
      )}
    </header>
  );
}
