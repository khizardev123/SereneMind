"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, type PanInfo } from "framer-motion";
import AnalyticsPanel from "@/components/serenemind/AnalyticsPanel";
import JournalArea from "@/components/serenemind/JournalArea";
import { AppFooter } from "@/components/ui/AppFooter";
import { AppHeader } from "@/components/ui/AppHeader";

type AnalyticsEntry = {
  label: string;
  crisis_prob: number;
  emotion: string;
  confidence: number;
  mental_state: string;
  severity: number;
  tags: string[];
  text_emotion?: string;
  face_emotion?: string | null;
  final_avatar_emotion?: string;
  is_stress?: boolean;
};

const DRAWER_TRANSITION = { duration: 0.28, ease: "easeOut" as const };

function InsightsDrawerShell({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`relative flex h-full max-h-full flex-col overflow-hidden rounded-l-2xl border border-border/50 bg-card/88 shadow-[0_8px_40px_-12px_rgba(15,23,42,0.32)] backdrop-blur-xl ${className}`}
    >
      {children}
    </div>
  );
}

export default function ChatPage() {
  const [analyticsEntries, setAnalyticsEntries] = useState<AnalyticsEntry[]>([]);
  const [totalEntries, setTotalEntries] = useState(0);
  const [insightsOpen, setInsightsOpen] = useState(false);
  const drawerRef = useRef<HTMLDivElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);

  const showInsightsFab = totalEntries > 0 && !insightsOpen;

  const handleNewEntry = useCallback(
    (entry: Omit<AnalyticsEntry, "label">) => {
      setTotalEntries((prev) => {
        const next = prev + 1;
        setAnalyticsEntries((prevEntries) => [
          ...prevEntries,
          { label: `L${next}`, ...entry },
        ]);
        return next;
      });
    },
    [],
  );

  const handleResponseComplete = useCallback(() => {
    // FAB visibility is driven by totalEntries after onNewEntry runs.
  }, []);

  const openInsights = useCallback(() => {
    setInsightsOpen(true);
  }, []);

  const closeInsights = useCallback(() => {
    setInsightsOpen(false);
  }, []);

  const handleSheetDragEnd = useCallback(
    (_: unknown, info: PanInfo) => {
      if (info.offset.y > 72 || info.velocity.y > 400) {
        closeInsights();
      }
    },
    [closeInsights],
  );

  useEffect(() => {
    if (!insightsOpen) return;

    const container =
      window.matchMedia("(min-width: 768px)").matches
        ? drawerRef.current
        : sheetRef.current;
    const firstFocusable = container?.querySelector<HTMLElement>(
      'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
    );
    firstFocusable?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        closeInsights();
        return;
      }

      if (e.key !== "Tab") return;

      const container =
        window.matchMedia("(min-width: 768px)").matches
          ? drawerRef.current
          : sheetRef.current;
      if (!container) return;

      const focusable = container.querySelectorAll<HTMLElement>(
        'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
      );
      const list = Array.from(focusable).filter(
        (el) => el.offsetParent !== null || el === document.activeElement,
      );
      if (list.length === 0) return;

      const first = list[0];
      const last = list[list.length - 1];

      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [insightsOpen, closeInsights]);

  return (
    <div className="page-shell flex h-[100dvh] flex-col overflow-hidden">
      <AppHeader
        title="Support chat"
        maxWidth="5xl"
        nav={[
          { href: "/dashboard", label: "Dashboard" },
          { href: "/chat", label: "Chat" },
          { href: "/journal", label: "Journal" },
          { href: "/profile", label: "Profile" },
        ]}
      />

      <main className="relative mx-auto flex w-full max-w-[52rem] flex-1 flex-col overflow-hidden px-4 pb-2 pt-3 md:px-6 md:pb-2.5 md:pt-4 lg:px-8 lg:pt-5">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={DRAWER_TRANSITION}
          className="glass-panel flex min-h-0 flex-1 flex-col overflow-hidden rounded-3xl p-3 md:p-4 lg:px-5 lg:py-4"
        >
          <JournalArea
            onNewEntry={handleNewEntry}
            onResponseComplete={handleResponseComplete}
          />
        </motion.div>

        <AnimatePresence>
          {showInsightsFab && (
            <motion.div
              key="insights-fab"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 8 }}
              transition={DRAWER_TRANSITION}
              className="pointer-events-none fixed inset-x-0 bottom-5 z-30 flex justify-center px-4 md:bottom-6"
            >
              <motion.button
                type="button"
                onClick={openInsights}
                aria-label="View AI Wellness Insights"
                whileHover={{ y: -1 }}
                whileTap={{ scale: 0.99 }}
                animate={{
                  boxShadow: [
                    "0 8px 28px -8px rgba(79,70,229,0.25)",
                    "0 8px 32px -4px rgba(79,70,229,0.45)",
                    "0 8px 28px -8px rgba(79,70,229,0.25)",
                  ],
                }}
                transition={{
                  boxShadow: { duration: 2.4, repeat: Infinity, ease: "easeInOut" },
                }}
                className="pointer-events-auto inline-flex items-center gap-2 rounded-full border border-primary/25 bg-card/90 px-5 py-2.5 text-sm font-medium text-foreground shadow-lg backdrop-blur-md transition-colors hover:border-primary/40 hover:bg-card focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
              >
                <span aria-hidden>🧠</span>
                View AI Wellness Insights
              </motion.button>
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence initial={false}>
          {insightsOpen && (
            <>
              <motion.button
                type="button"
                key="desktop-backdrop"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={DRAWER_TRANSITION}
                className="fixed inset-0 z-40 hidden bg-black/30 backdrop-blur-[2px] md:block"
                aria-label="Close AI Wellness Insights"
                onClick={closeInsights}
              />
              <motion.aside
                key="desktop-drawer"
                ref={drawerRef}
                role="dialog"
                aria-modal="true"
                aria-label="AI Wellness Insights"
                initial={{ x: "100%" }}
                animate={{ x: 0 }}
                exit={{ x: "100%" }}
                transition={DRAWER_TRANSITION}
                className="fixed inset-y-0 right-0 z-50 hidden h-full w-full max-w-[min(88vw,280px)] md:flex md:max-w-[300px] lg:max-w-[340px]"
              >
                <InsightsDrawerShell className="h-full w-full rounded-none rounded-l-2xl">
                  <AnalyticsPanel
                    entries={analyticsEntries}
                    totalEntries={totalEntries}
                    onClose={closeInsights}
                  />
                </InsightsDrawerShell>
              </motion.aside>
            </>
          )}
        </AnimatePresence>

        <AnimatePresence initial={false}>
          {insightsOpen && (
            <>
              <motion.button
                type="button"
                key="mobile-backdrop"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={DRAWER_TRANSITION}
                className="fixed inset-0 z-40 bg-black/30 backdrop-blur-[2px] md:hidden"
                aria-label="Close AI Wellness Insights"
                onClick={closeInsights}
              />
              <motion.div
                key="mobile-sheet"
                ref={sheetRef}
                role="dialog"
                aria-modal="true"
                aria-label="AI Wellness Insights"
                drag="y"
                dragConstraints={{ top: 0, bottom: 0 }}
                dragElastic={{ top: 0.05, bottom: 0.4 }}
                onDragEnd={handleSheetDragEnd}
                initial={{ y: "100%" }}
                animate={{ y: 0 }}
                exit={{ y: "100%" }}
                transition={DRAWER_TRANSITION}
                className="fixed inset-x-0 bottom-0 z-50 flex max-h-[min(62dvh,30rem)] flex-col overflow-hidden rounded-t-2xl border border-border/60 bg-card/95 shadow-[0_-12px_40px_-12px_rgba(15,23,42,0.35)] backdrop-blur-xl md:hidden"
              >
                <div
                  className="flex flex-shrink-0 justify-center pt-2 pb-1"
                  aria-hidden
                >
                  <div className="h-1 w-10 rounded-full bg-border/80" />
                </div>
                <div className="min-h-0 flex-1">
                  <InsightsDrawerShell className="h-full rounded-none rounded-t-2xl border-0 bg-transparent shadow-none backdrop-blur-none">
                    <AnalyticsPanel
                      entries={analyticsEntries}
                      totalEntries={totalEntries}
                      onClose={closeInsights}
                    />
                  </InsightsDrawerShell>
                </div>
              </motion.div>
            </>
          )}
        </AnimatePresence>
      </main>

      <AppFooter compact maxWidth="5xl" />
    </div>
  );
}
