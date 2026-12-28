import { Camera, Code2, UserRound } from "lucide-react";

const GITHUB_URL = "https://github.com/khizardev123";
const INSTAGRAM_URL =
  "https://www.instagram.com/khizarx56?igsh=dzlubmg3N3NocHh1";

export function MeetCreatorCard() {
  return (
    <section className="relative overflow-hidden rounded-3xl border border-primary/30 bg-gradient-to-br from-card via-card to-soft-blue/40 p-6 shadow-elevated md:p-8">
      <div
        className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-primary/20 blur-3xl"
        aria-hidden
      />
      <div
        className="pointer-events-none absolute -bottom-20 -left-10 h-40 w-40 rounded-full bg-accent/15 blur-3xl"
        aria-hidden
      />

      <p className="relative text-xs font-medium uppercase tracking-[0.2em] text-primary">
        Meet the Creator
      </p>

      <div className="relative mt-6 flex flex-col gap-6 sm:flex-row sm:items-start">
        <div className="mx-auto flex h-24 w-24 flex-shrink-0 items-center justify-center rounded-full border border-primary/35 bg-primary/15 shadow-[0_0_32px_rgba(79,70,229,0.28)] sm:mx-0">
          <UserRound className="h-11 w-11 text-accent" aria-hidden />
        </div>

        <div className="min-w-0 flex-1 text-center sm:text-left">
          <h2 className="font-serif text-2xl text-foreground md:text-3xl">
            👨‍💻 Muhammad Khizar Arif
          </h2>
          <p className="mt-2 text-sm font-medium text-accent">
            Developer of SereneMind AI
          </p>
          <p className="mt-4 text-sm leading-relaxed text-foreground-secondary">
            Passionate about applying artificial intelligence to improve mental
            health support, emotion-aware systems, and user-centered digital
            experiences.
          </p>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-3 sm:justify-start">
            <a
              href={GITHUB_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-primary inline-flex gap-2 px-5 py-2.5 text-sm"
            >
              <Code2 className="h-4 w-4" aria-hidden />
              🐙 View GitHub
            </a>
            <a
              href={INSTAGRAM_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-secondary inline-flex gap-2 px-5 py-2.5 text-sm"
            >
              <Camera className="h-4 w-4" aria-hidden />
              📷 Follow on Instagram
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
