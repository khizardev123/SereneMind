"use client";

import { useState, type ReactNode } from "react";
import {
  BookOpen,
  Rocket,
  UserPlus,
  LogIn,
  MessageCircle,
  Smile,
  Volume2,
  Camera,
  NotebookPen,
  Brain,
  Sparkles,
  Shield,
  HelpCircle,
  ChevronDown,
  type LucideIcon,
} from "lucide-react";

type DocSection = {
  id: string;
  title: string;
  icon: LucideIcon;
  summary: string;
  body: ReactNode;
};

const SECTIONS: DocSection[] = [
  {
    id: "introduction",
    title: "Introduction to SereneMind",
    icon: BookOpen,
    summary: "A calm AI companion for emotional wellbeing.",
    body: (
      <>
        <p>
          SereneMind is an AI-powered mental wellness companion. It brings
          supportive chat, thoughtful journaling, and emotion-aware insights into
          one private space.
        </p>
        <p>
          You can talk about how you feel, reflect in a journal, and receive
          gentle, personalised responses. SereneMind is designed for everyday
          emotional support — not as a substitute for professional mental health
          care.
        </p>
      </>
    ),
  },
  {
    id: "getting-started",
    title: "Getting Started",
    icon: Rocket,
    summary: "Create an account, sign in, and explore your space.",
    body: (
      <>
        <ol className="list-decimal space-y-2 pl-5">
          <li>Open SereneMind and choose <strong>Get started</strong>.</li>
          <li>Create an account with your name, email, and password.</li>
          <li>Sign in to reach your dashboard.</li>
          <li>
            Explore <strong>Chat</strong> for conversations and{" "}
            <strong>Journal</strong> for private writing.
          </li>
        </ol>
        <p className="mt-3">
          Tip: Visit <strong>Profile</strong> to share preferences so replies
          feel more personal over time.
        </p>
      </>
    ),
  },
  {
    id: "creating-account",
    title: "Creating an Account",
    icon: UserPlus,
    summary: "Sign up in a few simple steps.",
    body: (
      <>
        <p>On the Sign up page, enter:</p>
        <ul className="mt-2 list-disc space-y-1.5 pl-5">
          <li>Your name</li>
          <li>A valid email address</li>
          <li>A secure password</li>
        </ul>
        <p className="mt-3">
          After a successful registration, continue to sign in. Your account
          unlocks chat, journaling, and personalised memory for your sessions.
        </p>
      </>
    ),
  },
  {
    id: "login",
    title: "Login",
    icon: LogIn,
    summary: "Return to your private wellness space.",
    body: (
      <>
        <p>
          Use the Sign in page with the email and password you registered with.
          Once signed in, you&apos;ll land on your dashboard with quick access
          to Chat, Journal, and Profile.
        </p>
        <p>
          If sign-in fails, check your credentials and connection, then try
          again. Your session stays private to your account.
        </p>
      </>
    ),
  },
  {
    id: "ai-chat",
    title: "AI Chat Assistant",
    icon: MessageCircle,
    summary: "Talk freely with your SereneMind companion.",
    body: (
      <>
        <p>
          Open <strong>Chat</strong> to message SereneMind. Share how your day is
          going, talk about stress or joy, ask questions, or simply say hello.
        </p>
        <ul className="mt-2 list-disc space-y-1.5 pl-5">
          <li>Press Share (or Ctrl+Enter) to send a message</li>
          <li>Replies stay short, natural, and supportive</li>
          <li>SereneMind follows your current topic without forcing old ones</li>
        </ul>
        <p className="mt-3">
          If you&apos;re in serious distress, SereneMind may encourage you to
          reach out to trusted people or local helplines.
        </p>
      </>
    ),
  },
  {
    id: "ai-avatar",
    title: "AI Avatar",
    icon: Smile,
    summary: "A warm visual presence during conversation.",
    body: (
      <>
        <p>
          In chat, you&apos;ll see a SereneMind avatar that reacts gently to the
          flow of conversation — for example, appearing thoughtful while a reply
          is preparing, or more expressive while speaking.
        </p>
        <p>
          The avatar is there to make the experience feel more human and
          present. It does not replace the text conversation, and you can still
          use chat fully with text alone.
        </p>
      </>
    ),
  },
  {
    id: "voice",
    title: "Voice Interaction",
    icon: Volume2,
    summary: "Optional spoken replies from your companion.",
    body: (
      <>
        <p>
          Use the voice control in chat to turn spoken replies on or off. When
          voice is enabled, SereneMind can read responses aloud after generating
          them.
        </p>
        <ul className="mt-2 list-disc space-y-1.5 pl-5">
          <li>Look for a soft “Speaking…” cue while audio plays</li>
          <li>Turn voice off anytime if you prefer reading only</li>
          <li>Voice enhances presence — it is completely optional</li>
        </ul>
      </>
    ),
  },
  {
    id: "face-emotion",
    title: "Face Emotion Detection (MediaPipe)",
    icon: Camera,
    summary: "Optional camera cues for more expressive responses.",
    body: (
      <>
        <p>
          You can enable face tracking in chat. When the camera is on and a face
          is detected, SereneMind may use light facial cues (such as expression
          signals) to help the avatar feel more aligned with the moment.
        </p>
        <p>
          Face tracking runs for your interactive experience when you choose to
          enable it. You can turn the camera off at any time. Text chat and
          journaling still work fully without it.
        </p>
      </>
    ),
  },
  {
    id: "journal",
    title: "Journal",
    icon: NotebookPen,
    summary: "Write privately and reflect at your own pace.",
    body: (
      <>
        <p>
          The Journal is your quiet writing space. Capture thoughts, moods, or
          moments from your day — there is no right amount to write.
        </p>
        <ul className="mt-2 list-disc space-y-1.5 pl-5">
          <li>Start a new entry whenever you like</li>
          <li>Optionally note how you feel before or while writing</li>
          <li>Review past entries to see your own patterns over time</li>
        </ul>
        <p className="mt-3">
          Entries are tied to your account so your reflections stay in your
          personal space.
        </p>
      </>
    ),
  },
  {
    id: "analysis",
    title: "AI Mental Health Analysis",
    icon: Brain,
    summary: "Gentle, explainable insight after conversation.",
    body: (
      <>
        <p>
          After chat messages, you may open{" "}
          <strong>AI Mental Health Analysis</strong> for a structured reflection
          — including inferred emotion, mental-state signals, and current
          emotional intensity.
        </p>
        <p>
          These insights help you notice patterns. They are supportive context,
          not a clinical diagnosis. Always use your own judgment and seek
          professional help when you need it.
        </p>
      </>
    ),
  },
  {
    id: "memory",
    title: "Personalized Memory",
    icon: Sparkles,
    summary: "Relevant details, recalled only when helpful.",
    body: (
      <>
        <p>
          SereneMind can remember meaningful details you share — such as
          preferences, hobbies, or goals — so later conversations feel more
          personal.
        </p>
        <p>
          Memories are used carefully: only when they fit what you&apos;re
          talking about now. Unrelated details stay out of the way, and SereneMind
          won&apos;t invent things you never said.
        </p>
      </>
    ),
  },
  {
    id: "privacy",
    title: "Privacy & Security",
    icon: Shield,
    summary: "Your space is private to your account.",
    body: (
      <>
        <p>
          Your journal and chat experience are protected behind sign-in. Each
          person&apos;s conversations and memories stay isolated to their own
          account.
        </p>
        <ul className="mt-2 list-disc space-y-1.5 pl-5">
          <li>Use a strong, unique password</li>
          <li>Sign out on shared devices when finished</li>
          <li>Enable the camera only when you want face-aware features</li>
        </ul>
        <p className="mt-3">
          SereneMind is built for supportive reflection. Treat it as a private
          wellness tool — and seek emergency or professional care if you are in
          crisis.
        </p>
      </>
    ),
  },
  {
    id: "faq",
    title: "Frequently Asked Questions",
    icon: HelpCircle,
    summary: "Quick answers to common questions.",
    body: (
      <div className="space-y-4">
        <div>
          <p className="font-medium text-foreground">Is SereneMind a therapist?</p>
          <p className="mt-1">
            No. It offers supportive conversation and reflection tools, but it
            does not replace professional mental health care.
          </p>
        </div>
        <div>
          <p className="font-medium text-foreground">Do I need the camera?</p>
          <p className="mt-1">
            No. Camera and face tracking are optional. Chat, journal, and voice
            work without them.
          </p>
        </div>
        <div>
          <p className="font-medium text-foreground">Will SereneMind remember everything?</p>
          <p className="mt-1">
            It may recall useful personal details when relevant. It won&apos;t
            invent memories or force unrelated past topics into new chats.
          </p>
        </div>
        <div>
          <p className="font-medium text-foreground">What should I do in a crisis?</p>
          <p className="mt-1">
            Contact a trusted person or local emergency / mental health helpline
            immediately. In Pakistan, Umang (0317-4288665) is available 24/7.
          </p>
        </div>
        <div>
          <p className="font-medium text-foreground">Who built SereneMind?</p>
          <p className="mt-1">
            SereneMind was developed by Muhammad Khizar Arif as research in
            AI-assisted mental health support. Version 1.0.
          </p>
        </div>
      </div>
    ),
  },
];

function DocAccordionItem({
  section,
  open,
  onToggle,
}: {
  section: DocSection;
  open: boolean;
  onToggle: () => void;
}) {
  const Icon = section.icon;

  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-card transition-colors hover:border-primary/35">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className="flex w-full items-start gap-4 px-5 py-4 text-left transition-colors hover:bg-hover-bg/40"
      >
        <span className="mt-0.5 flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-primary/15 text-primary">
          <Icon className="h-5 w-5" aria-hidden />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-serif text-lg text-foreground">
            {section.title}
          </span>
          <span className="mt-1 block text-sm text-foreground-secondary">
            {section.summary}
          </span>
        </span>
        <ChevronDown
          className={`mt-2 h-5 w-5 flex-shrink-0 text-foreground-secondary transition-transform duration-200 ${
            open ? "rotate-180" : ""
          }`}
          aria-hidden
        />
      </button>
      <div
        className={`grid transition-[grid-template-rows] duration-250 ease-out ${
          open ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
        }`}
      >
        <div className="overflow-hidden">
          <div className="space-y-3 border-t border-border/80 px-5 pb-5 pt-4 text-sm leading-relaxed text-foreground-secondary [&>p:first-child]:mt-0">
            {section.body}
          </div>
        </div>
      </div>
    </div>
  );
}

export function DocsContent() {
  const [openId, setOpenId] = useState<string | null>("introduction");

  return (
    <div className="space-y-3">
      <div className="mb-2 flex flex-wrap gap-2">
        {SECTIONS.map((section) => {
          const Icon = section.icon;
          const active = openId === section.id;
          return (
            <button
              key={section.id}
              type="button"
              onClick={() => setOpenId(section.id)}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs transition ${
                active
                  ? "border-primary/50 bg-primary/15 text-foreground"
                  : "border-border bg-card text-foreground-secondary hover:border-primary/35 hover:text-foreground"
              }`}
            >
              <Icon className="h-3.5 w-3.5" aria-hidden />
              {section.title.replace(/\s*\(.*\)\s*$/, "")}
            </button>
          );
        })}
      </div>

      {SECTIONS.map((section) => (
        <DocAccordionItem
          key={section.id}
          section={section}
          open={openId === section.id}
          onToggle={() =>
            setOpenId((current) =>
              current === section.id ? null : section.id,
            )
          }
        />
      ))}
    </div>
  );
}
