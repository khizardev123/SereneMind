import Link from "next/link";
import { ContactConnect } from "@/components/about/ContactConnect";
import { MeetCreatorCard } from "@/components/about/MeetCreatorCard";
import { OurVision } from "@/components/about/OurVision";
import { ResearchTechnologies } from "@/components/about/ResearchTechnologies";
import { AppFooter } from "@/components/ui/AppFooter";
import { AuthHeader } from "@/components/ui/AuthHeader";

export const metadata = {
  title: "About SereneMind",
  description:
    "Learn about SereneMind — an AI-powered mental wellness companion developed by Muhammad Khizar Arif.",
};

export default function AboutPage() {
  return (
    <div className="page-shell flex min-h-screen flex-col">
      <AuthHeader ctaHref="/signup" ctaLabel="Get started" />

      <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col px-6 py-12 md:py-16">
        <div className="fade-in mb-10">
          <p className="mb-3 text-sm font-medium uppercase tracking-[0.2em] text-primary">
            About
          </p>
          <h1 className="section-title">SereneMind</h1>
          <p className="section-subtitle max-w-2xl">
            An AI-powered mental wellness companion designed to support emotional
            wellbeing through empathetic conversation, intelligent emotion
            analysis, and personalised interactions.
          </p>
        </div>

        <div className="fade-in-delay-1 space-y-10">
          <section className="card-padded">
            <h2 className="font-serif text-xl text-foreground">What it is</h2>
            <p className="mt-3 text-sm leading-relaxed text-foreground-secondary">
              SereneMind is a research-driven application that brings journaling,
              supportive dialogue, and emotion-aware insights into one calm
              space. It helps users reflect on how they feel, track emotional
              patterns, and receive gentle, memory-aware guidance from an AI
              companion.
            </p>
          </section>

          <section className="card-padded">
            <h2 className="font-serif text-xl text-foreground">Purpose</h2>
            <p className="mt-3 text-sm leading-relaxed text-foreground-secondary">
              The project explores how artificial intelligence can assist mental
              wellness — offering empathetic conversations, real-time emotion
              understanding, and personalised support — while keeping the
              experience private, accessible, and easy to use.
            </p>
          </section>

          <section className="card-padded">
            <h2 className="font-serif text-xl text-foreground">Capabilities</h2>
            <ul className="mt-3 space-y-2 text-sm leading-relaxed text-foreground-secondary">
              <li className="flex gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 flex-shrink-0 rounded-full bg-primary" />
                Empathetic, context-aware conversations with a SereneMind companion
              </li>
              <li className="flex gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 flex-shrink-0 rounded-full bg-primary" />
                Intelligent emotion and mental-state analysis to inform supportive replies
              </li>
              <li className="flex gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 flex-shrink-0 rounded-full bg-primary" />
                Personalised interactions guided by remembered preferences and history
              </li>
              <li className="flex gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 flex-shrink-0 rounded-full bg-primary" />
                Optional avatar voice and face-aware expression for a more natural presence
              </li>
            </ul>
          </section>

          <section className="card-padded border-l-4 border-l-warning/70">
            <h2 className="font-serif text-xl text-foreground">Important notice</h2>
            <p className="mt-3 text-sm leading-relaxed text-foreground-secondary">
              SereneMind can provide support and guidance through conversation,
              but it is <span className="text-foreground">not a replacement</span>{" "}
              for professional mental health care, diagnosis, or emergency
              services. If you are in crisis, please contact a qualified
              professional or a local helpline immediately.
            </p>
          </section>

          <MeetCreatorCard />

          <ContactConnect />

          <ResearchTechnologies />

          <section className="card-padded bg-gradient-to-br from-card to-background-secondary">
            <p className="text-xs font-medium uppercase tracking-[0.18em] text-primary">
              Credits
            </p>
            <p className="mt-4 text-sm text-foreground-secondary">Developed by</p>
            <p className="mt-1 font-serif text-2xl text-foreground">
              Muhammad Khizar Arif
            </p>
            <p className="mt-3 text-sm text-foreground-secondary">
              Research in AI-assisted Mental Health Support
            </p>
            <p className="mt-6 inline-flex rounded-full border border-border bg-background-secondary/80 px-3 py-1 text-xs text-foreground-secondary">
              Version 1.0
            </p>
          </section>

          <OurVision />
        </div>

        <div className="fade-in-delay-2 mt-10 flex flex-wrap gap-3">
          <Link href="/signup" className="btn-primary">
            Get started
          </Link>
          <Link href="/docs" className="btn-secondary">
            Read documentation
          </Link>
          <Link href="/privacy" className="btn-secondary">
            Privacy Policy
          </Link>
          <Link href="/" className="btn-secondary">
            Back home
          </Link>
        </div>
      </main>

      <AppFooter maxWidth="4xl" />
    </div>
  );
}
