import {
  Bot,
  Brain,
  Database,
  HardDrive,
  KeyRound,
  Layers,
  Network,
  ScanFace,
  Server,
  Volume2,
  type LucideIcon,
} from "lucide-react";

type TechItem = {
  name: string;
  description: string;
  icon: LucideIcon;
};

const TECHNOLOGIES: TechItem[] = [
  {
    name: "Next.js",
    description: "Modern React frontend and application shell",
    icon: Layers,
  },
  {
    name: "FastAPI",
    description: "High-performance backend services for AI features",
    icon: Server,
  },
  {
    name: "MongoDB",
    description: "Primary user accounts and application data",
    icon: Database,
  },
  {
    name: "SQLite",
    description: "Local session and avatar-service persistence",
    icon: HardDrive,
  },
  {
    name: "Pinecone",
    description: "Vector memory for personalised recall",
    icon: Network,
  },
  {
    name: "Ollama",
    description: "Local conversational language model generation",
    icon: Bot,
  },
  {
    name: "MediaPipe",
    description: "Face mesh signals for expressive interaction",
    icon: ScanFace,
  },
  {
    name: "JWT Authentication",
    description: "Secure signed sessions across the platform",
    icon: KeyRound,
  },
  {
    name: "Text-to-Speech",
    description: "Optional spoken replies from the companion",
    icon: Volume2,
  },
  {
    name: "Emotion Analysis",
    description: "Unified emotion and mental-state understanding",
    icon: Brain,
  },
  {
    name: "AI Avatar",
    description: "Visual presence that responds during conversation",
    icon: Bot,
  },
];

export function ResearchTechnologies() {
  return (
    <section className="space-y-5">
      <div>
        <p className="text-xs font-medium uppercase tracking-[0.2em] text-primary">
          Research & Technologies
        </p>
        <h2 className="mt-2 font-serif text-2xl text-foreground">
          Built as one integrated AI platform
        </h2>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-foreground-secondary">
          SereneMind combines multiple AI and software technologies — from
          conversational models and emotion analysis to vector memory and
          face-aware interaction — into a single mental wellness experience.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {TECHNOLOGIES.map((tech) => {
          const Icon = tech.icon;
          return (
            <div
              key={tech.name}
              className="group rounded-2xl border border-border bg-card p-4 shadow-card transition duration-300 hover:-translate-y-0.5 hover:border-primary/45 hover:shadow-[0_12px_32px_-18px_rgba(79,70,229,0.45)]"
            >
              <div className="flex items-start gap-3">
                <span className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-primary/15 text-primary transition group-hover:bg-primary/25 group-hover:shadow-[0_0_20px_rgba(139,92,246,0.3)]">
                  <Icon className="h-5 w-5" aria-hidden />
                </span>
                <div className="min-w-0">
                  <h3 className="font-medium text-foreground">{tech.name}</h3>
                  <p className="mt-1 text-xs leading-relaxed text-foreground-secondary">
                    {tech.description}
                  </p>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
