import { type ReactNode } from "react";
import { Camera, Code2, MessageCircle, Share2 } from "lucide-react";

const LINKS = {
  whatsapp: "https://wa.me/923270632057",
  github: "https://github.com/khizardev123",
  facebook: "https://www.facebook.com/share/1JT5NMkb7A/",
  instagramSerene:
    "https://www.instagram.com/serenemindai?igsh=YWhzYWZ3cDNrZW4=",
  instagramKhizar:
    "https://www.instagram.com/khizarx56?igsh=dzlubmg3N3NocHh1",
};

type ContactCardProps = {
  icon: ReactNode;
  emoji: string;
  title: string;
  description: string;
  actionLabel: string;
  href: string;
};

function ContactCard({
  icon,
  emoji,
  title,
  description,
  actionLabel,
  href,
}: ContactCardProps) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="group card-padded flex h-full flex-col border-border/90 transition duration-300 hover:-translate-y-1 hover:border-primary/45 hover:shadow-[0_12px_36px_-16px_rgba(79,70,229,0.45)]"
    >
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/15 text-primary shadow-[0_0_24px_rgba(79,70,229,0.2)] transition group-hover:shadow-[0_0_28px_rgba(139,92,246,0.35)]">
        {icon}
      </div>
      <h3 className="font-serif text-xl text-foreground">
        <span className="mr-2" aria-hidden>
          {emoji}
        </span>
        {title}
      </h3>
      <p className="mt-2 flex-1 text-sm leading-relaxed text-foreground-secondary">
        {description}
      </p>
      <span className="btn-secondary mt-5 inline-flex w-full justify-center px-4 py-2.5 text-sm pointer-events-none">
        {actionLabel}
      </span>
    </a>
  );
}

export function ContactConnect() {
  return (
    <section className="space-y-5">
      <div>
        <p className="text-xs font-medium uppercase tracking-[0.2em] text-primary">
          Contact & Connect
        </p>
        <h2 className="mt-2 font-serif text-2xl text-foreground">
          Stay in touch
        </h2>
        <p className="mt-2 max-w-2xl text-sm text-foreground-secondary">
          Reach out, follow updates, or explore the project through these
          channels.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <ContactCard
          href={LINKS.whatsapp}
          icon={<MessageCircle className="h-7 w-7" aria-hidden />}
          emoji="💬"
          title="WhatsApp"
          description="Message us directly on WhatsApp."
          actionLabel="Open WhatsApp"
        />
        <ContactCard
          href={LINKS.github}
          icon={<Code2 className="h-7 w-7" aria-hidden />}
          emoji="🐙"
          title="GitHub"
          description="Explore the project's source code and development updates."
          actionLabel="View GitHub"
        />
        <ContactCard
          href={LINKS.facebook}
          icon={<Share2 className="h-7 w-7" aria-hidden />}
          emoji="📘"
          title="Facebook"
          description="Follow SereneMind AI on Facebook."
          actionLabel="Open Facebook"
        />
        <ContactCard
          href={LINKS.instagramSerene}
          icon={<Camera className="h-7 w-7" aria-hidden />}
          emoji="📷"
          title="Instagram · SereneMind AI"
          description="Follow the official SereneMind AI Instagram page."
          actionLabel="Open SereneMind AI"
        />
        <ContactCard
          href={LINKS.instagramKhizar}
          icon={<Camera className="h-7 w-7" aria-hidden />}
          emoji="📷"
          title="Instagram · Muhammad Khizar Arif"
          description="Follow the developer on Instagram."
          actionLabel="Open developer profile"
        />
      </div>
    </section>
  );
}
