import Link from "next/link";
import { AppFooter } from "@/components/ui/AppFooter";
import { AuthHeader } from "@/components/ui/AuthHeader";

export const metadata = {
  title: "Privacy Policy | SereneMind",
  description:
    "Privacy Policy for SereneMind — how your account, conversations, and optional camera features are handled.",
};

export default function PrivacyPage() {
  return (
    <div className="page-shell flex min-h-screen flex-col">
      <AuthHeader ctaHref="/signup" ctaLabel="Get started" />

      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-6 py-12 md:py-16">
        <div className="fade-in mb-10">
          <p className="mb-3 text-sm font-medium uppercase tracking-[0.2em] text-primary">
            Legal
          </p>
          <h1 className="section-title">Privacy Policy</h1>
          <p className="section-subtitle max-w-2xl">
            How SereneMind handles your information for this research-driven
            mental wellness experience. Last updated for Version 1.0.
          </p>
        </div>

        <div className="fade-in-delay-1 space-y-5 text-sm leading-relaxed text-foreground-secondary">
          <section className="card-padded">
            <h2 className="font-serif text-xl text-foreground">Overview</h2>
            <p className="mt-3">
              SereneMind is designed to keep your wellness journey private to
              your account. This page explains what information the application
              uses and how features like chat, journaling, memory, and optional
              camera interaction work from a privacy perspective.
            </p>
          </section>

          <section className="card-padded">
            <h2 className="font-serif text-xl text-foreground">Account information</h2>
            <p className="mt-3">
              When you create an account, SereneMind stores details needed for
              sign-in and personalisation — such as your name, email, password
              (securely hashed), and optional profile preferences. Passwords are
              never shown in the interface.
            </p>
          </section>

          <section className="card-padded">
            <h2 className="font-serif text-xl text-foreground">Conversations & journal</h2>
            <p className="mt-3">
              Chat messages and journal entries are associated with your account
              so the experience can remain continuous and personal. Other users
              cannot access your conversations or journal content through the
              normal application flows.
            </p>
          </section>

          <section className="card-padded">
            <h2 className="font-serif text-xl text-foreground">Personalised memory</h2>
            <p className="mt-3">
              SereneMind may store meaningful details you share — for example
              preferences or goals — so later replies can feel more relevant.
              Memory is used when related to the current conversation and is not
              meant to invent information you never provided.
            </p>
          </section>

          <section className="card-padded">
            <h2 className="font-serif text-xl text-foreground">Camera & face tracking</h2>
            <p className="mt-3">
              Face emotion detection is optional. Camera access is used only
              when you enable the feature. You can turn it off at any time. Chat
              and journaling continue to work without the camera.
            </p>
          </section>

          <section className="card-padded">
            <h2 className="font-serif text-xl text-foreground">Security</h2>
            <p className="mt-3">
              Access to private areas of the app is protected by signed
              authentication sessions. We recommend using a strong, unique
              password and signing out on shared devices.
            </p>
          </section>

          <section className="card-padded border-l-4 border-l-warning/70">
            <h2 className="font-serif text-xl text-foreground">Important notice</h2>
            <p className="mt-3">
              SereneMind provides supportive tools for reflection and
              conversation. It is not a replacement for professional mental
              health care. If you are in crisis, contact a qualified professional
              or a local helpline immediately.
            </p>
          </section>

          <section className="card-padded">
            <h2 className="font-serif text-xl text-foreground">Contact</h2>
            <p className="mt-3">
              For questions about this Privacy Policy or SereneMind, visit the{" "}
              <Link href="/about" className="text-primary hover:underline">
                About
              </Link>{" "}
              page Contact & Connect section, or explore the{" "}
              <Link href="/docs" className="text-primary hover:underline">
                Documentation
              </Link>
              .
            </p>
          </section>
        </div>

        <div className="fade-in-delay-2 mt-10 flex flex-wrap gap-3">
          <Link href="/about" className="btn-primary">
            Back to About
          </Link>
          <Link href="/" className="btn-secondary">
            Home
          </Link>
        </div>
      </main>

      <AppFooter maxWidth="3xl" />
    </div>
  );
}
