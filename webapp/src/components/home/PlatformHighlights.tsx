import { Bot, Brain, Shield, type LucideIcon } from "lucide-react";

type Highlight = {
  emoji: string;
  title: string;
  description: string;
  icon: LucideIcon;
};

const HIGHLIGHTS: Highlight[] = [
  {
    emoji: "🤖",
    title: "AI-Powered Conversations",
    description:
      "Engage in natural, empathetic conversations designed to support emotional well-being and meaningful daily interactions.",
    icon: Bot,
  },
  {
    emoji: "🧠",
    title: "Emotion-Aware Responses",
    description:
      "Advanced AI analyzes emotional context to provide thoughtful, context-aware, and supportive responses.",
    icon: Brain,
  },
  {
    emoji: "🔒",
    title: "Secure & Private Authentication",
    description:
      "Every conversation is securely associated with your own account, ensuring personalized experiences and protected data.",
    icon: Shield,
  },
];

export function PlatformHighlights() {
  return (
    <section
      className="relative z-10 border-t border-border/60 bg-gradient-to-b from-transparent via-background-secondary/40 to-transparent px-6 py-16 md:py-20"
      aria-labelledby="platform-highlights-heading"
    >
      <div className="mx-auto max-w-5xl">
        <div className="fade-in mx-auto mb-10 max-w-2xl text-center md:mb-12">
          <h2
            id="platform-highlights-heading"
            className="font-serif text-2xl text-foreground md:text-3xl"
          >
            Why Choose SereneMind?
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-foreground-secondary md:text-base">
            Intelligent technology designed to support emotional well-being
            through secure, personalized, and emotion-aware interactions.
          </p>
        </div>

        <div className="fade-in-delay-1 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 lg:gap-6">
          {HIGHLIGHTS.map((item) => {
            const Icon = item.icon;
            return (
              <article
                key={item.title}
                className="group relative overflow-hidden rounded-3xl border border-border/90 bg-gradient-to-br from-card via-card to-background-secondary/80 p-6 shadow-card transition duration-300 hover:-translate-y-1.5 hover:border-primary/45 hover:shadow-[0_18px_40px_-18px_rgba(79,70,229,0.45)] sm:p-7"
              >
                <div
                  className="pointer-events-none absolute -right-10 -top-10 h-28 w-28 rounded-full bg-primary/10 blur-2xl transition group-hover:bg-primary/20"
                  aria-hidden
                />

                <div className="relative mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/15 text-primary shadow-[0_0_24px_rgba(79,70,229,0.22)] transition duration-300 group-hover:bg-primary/25 group-hover:shadow-[0_0_28px_rgba(139,92,246,0.35)]">
                  <Icon className="h-7 w-7" aria-hidden />
                </div>

                <h3 className="relative font-serif text-xl text-foreground">
                  <span className="mr-2" aria-hidden>
                    {item.emoji}
                  </span>
                  {item.title}
                </h3>
                <p className="relative mt-3 text-sm leading-relaxed text-foreground-secondary">
                  {item.description}
                </p>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
