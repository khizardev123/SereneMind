import { Brain, Heart } from "lucide-react";

export function OurVision() {
  return (
    <section
      className="fade-in-delay-2 relative overflow-hidden rounded-3xl border border-primary/25 bg-gradient-to-br from-card via-soft-blue/50 to-background-secondary px-6 py-10 text-center shadow-elevated sm:px-10 md:px-14 md:py-14"
      aria-labelledby="our-vision-heading"
    >
      <div
        className="pointer-events-none absolute -left-20 top-0 h-56 w-56 rounded-full bg-primary/15 blur-3xl"
        aria-hidden
      />
      <div
        className="pointer-events-none absolute -bottom-24 -right-16 h-64 w-64 rounded-full bg-accent/15 blur-3xl"
        aria-hidden
      />

      <div className="relative mx-auto flex max-w-2xl flex-col items-center">
        <div className="mb-5 flex items-center justify-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-primary/15 text-primary shadow-[0_0_24px_rgba(79,70,229,0.25)]">
            <Brain className="h-5 w-5" aria-hidden />
          </span>
          <h2
            id="our-vision-heading"
            className="font-serif text-2xl text-foreground md:text-3xl"
          >
            Our Vision
          </h2>
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-accent/15 text-accent shadow-[0_0_24px_rgba(139,92,246,0.22)]">
            <Heart className="h-5 w-5" aria-hidden />
          </span>
        </div>

        <div className="space-y-5 text-sm leading-relaxed text-foreground-secondary md:text-[15px] md:leading-7">
          <p>
            We envision a future where artificial intelligence complements
            traditional mental healthcare by providing accessible, empathetic,
            and privacy-conscious digital support.
          </p>
          <p>
            SereneMind demonstrates how conversational AI, emotion recognition,
            personalized memory, intelligent virtual avatars, and human-centered
            design can work together to create meaningful mental wellness
            experiences.
          </p>
          <p>
            Our goal is not to replace mental health professionals, but to
            explore how AI can responsibly assist, support, and encourage people
            in their everyday emotional well-being.
          </p>
        </div>
      </div>
    </section>
  );
}
