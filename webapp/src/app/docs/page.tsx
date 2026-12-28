import Link from "next/link";
import { DocsContent } from "@/components/docs/DocsContent";
import { AppFooter } from "@/components/ui/AppFooter";
import { AuthHeader } from "@/components/ui/AuthHeader";

export const metadata = {
  title: "Documentation | SereneMind",
  description:
    "User guide for SereneMind — chat, avatar, journal, memory, privacy, and getting started.",
};

export default function DocsPage() {
  return (
    <div className="page-shell flex min-h-screen flex-col">
      <AuthHeader ctaHref="/signup" ctaLabel="Get started" />

      <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col px-6 py-12 md:py-16">
        <div className="fade-in mb-10">
          <p className="mb-3 text-sm font-medium uppercase tracking-[0.2em] text-primary">
            Documentation
          </p>
          <h1 className="section-title">How to use SereneMind</h1>
          <p className="section-subtitle max-w-2xl">
            A clear guide for chatting, journaling, using the avatar, and
            understanding privacy — written for everyday users.
          </p>
        </div>

        <div className="fade-in-delay-1 mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              title: "Start here",
              desc: "Create an account and open Chat or Journal.",
              href: "/signup",
              label: "Create account",
            },
            {
              title: "Talk & reflect",
              desc: "Use the AI companion and private journal anytime.",
              href: "/login",
              label: "Sign in",
            },
            {
              title: "Meet the project",
              desc: "Credits, purpose, and Version 1.0 details.",
              href: "/about",
              label: "About SereneMind",
            },
            {
              title: "Your privacy",
              desc: "How SereneMind handles account and conversation data.",
              href: "/privacy",
              label: "Privacy Policy",
            },
          ].map((card) => (
            <div key={card.title} className="card-padded flex flex-col">
              <h2 className="font-serif text-lg text-foreground">{card.title}</h2>
              <p className="mt-2 flex-1 text-sm text-foreground-secondary">
                {card.desc}
              </p>
              <Link href={card.href} className="nav-link mt-4 text-sm text-primary">
                {card.label} →
              </Link>
            </div>
          ))}
        </div>

        <div className="fade-in-delay-2">
          <DocsContent />
        </div>

        <div className="fade-in-delay-3 mt-10 rounded-2xl border border-border bg-card/80 p-5 text-sm text-foreground-secondary">
          <p className="font-medium text-foreground">Important reminder</p>
          <p className="mt-2 leading-relaxed">
            SereneMind provides supportive conversations and reflection tools.
            It is not a replacement for professional mental health care,
            diagnosis, or emergency services.
          </p>
        </div>
      </main>

      <AppFooter maxWidth="4xl" />
    </div>
  );
}
