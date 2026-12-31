"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Maximize2, Sparkles, X } from "lucide-react";
import { NataBuddyAvatar } from "@/components/buddy/NataBuddyAvatar";
import { NataAssistantChat } from "@/components/assistant/NataAssistantChat";
import { useBuddyStore } from "@/store/useBuddyStore";
import { useAssistantStore } from "@/store/useAssistantStore";
import { mapAssistantEmotionToAvatar } from "@/lib/assistantEmotion";
import { useMobileKeyboardViewport } from "@/hooks/useMobileKeyboardViewport";

export function NataFloatingWidget() {
  const pathname = usePathname();
  const isOpen = useAssistantStore((s) => s.isWidgetOpen);
  const isFabMenuOpen = useAssistantStore((s) => s.isFabMenuOpen);
  const aiState = useAssistantStore((s) => s.aiState);
  const lastEmotion = useAssistantStore((s) => s.lastEmotion);
  const toggleWidget = useAssistantStore((s) => s.toggleWidget);
  const setWidgetOpen = useAssistantStore((s) => s.setWidgetOpen);

  const buddyConfig = useBuddyStore((s) => s.config);
  const buddyMood = useBuddyStore((s) => s.mood);
  const fabVisual = mapAssistantEmotionToAvatar(lastEmotion, buddyMood);
  const { keyboardOpen, style: keyboardStyle } =
    useMobileKeyboardViewport(isOpen);
  const [bubbleVisible, setBubbleVisible] = useState(true);
  const [isDesktopViewport, setIsDesktopViewport] = useState(
    () =>
      typeof window !== "undefined" &&
      window.matchMedia("(min-width: 1024px)").matches
  );

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    const onChange = (event: MediaQueryListEvent) =>
      setIsDesktopViewport(event.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  // Bubble hilang begitu user mengetuk/klik di mana saja.
  useEffect(() => {
    if (!bubbleVisible) return;
    const dismiss = () => setBubbleVisible(false);
    document.addEventListener("pointerdown", dismiss, true);
    return () => document.removeEventListener("pointerdown", dismiss, true);
  }, [bubbleVisible]);

  // Mobile: tampil 5 detik lalu hilang. Desktop: tampil 5 detik, hilang,
  // lalu muncul lagi setelah 45 detik (looping).
  useEffect(() => {
    if (isOpen || isFabMenuOpen) return;
    if (bubbleVisible) {
      const timer = window.setTimeout(() => setBubbleVisible(false), 5000);
      return () => window.clearTimeout(timer);
    }
    if (!isDesktopViewport) return;
    const timer = window.setTimeout(() => setBubbleVisible(true), 45000);
    return () => window.clearTimeout(timer);
  }, [bubbleVisible, isDesktopViewport, isOpen, isFabMenuOpen]);

  // Hide floating widget on the dedicated /dashboard/assistant page
  if (pathname?.startsWith("/dashboard/assistant")) {
    return null;
  }

  // On mobile, some dashboard pages show the "+" FAB at the bottom-right above BottomTabs
  const hasMobileFab =
    pathname === "/dashboard" ||
    pathname?.startsWith("/dashboard/transactions") ||
    pathname?.startsWith("/dashboard/accounts") ||
    pathname?.startsWith("/dashboard/groups");

  const mobileBottomClass = hasMobileFab
    ? "bottom-[calc(9.5rem+env(safe-area-inset-bottom))]"
    : "bottom-[calc(5.25rem+env(safe-area-inset-bottom))]";

  return (
    <>
      {isOpen && (
        <>
          {/* Subtle backdrop on mobile so the chat sheet feels anchored */}
          <div
            onClick={() => setWidgetOpen(false)}
            className="fixed inset-0 z-40 bg-black/50 backdrop-blur-[1px] sm:hidden"
          />

          <div
            style={keyboardStyle}
            className={`fixed inset-x-0 bottom-[calc(4.75rem+env(safe-area-inset-bottom))] top-12 z-40 flex flex-col overflow-hidden border-border bg-card shadow-2xl sm:inset-auto sm:bottom-[calc(5.25rem+env(safe-area-inset-bottom))] sm:right-4 sm:top-auto sm:z-50 sm:h-[min(540px,calc(100dvh-9.5rem))] sm:w-[min(410px,calc(100vw-2rem))] sm:rounded-2xl sm:border lg:bottom-[5.75rem] lg:right-6 lg:h-[min(540px,calc(100dvh-8.5rem))] ${
              keyboardOpen ? "rounded-2xl border" : "rounded-t-2xl border-t"
            }`}
          >
            <div className="min-h-0 flex-1">
              <NataAssistantChat
                compact
                headerActions={
                  <>
                    <Link
                      href="/dashboard/assistant"
                      onClick={() => setWidgetOpen(false)}
                      title="Buka halaman penuh"
                      aria-label="Buka halaman penuh"
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border text-muted-foreground transition hover:bg-muted hover:text-foreground"
                    >
                      <Maximize2 className="h-3.5 w-3.5" />
                    </Link>
                    <button
                      type="button"
                      onClick={() => setWidgetOpen(false)}
                      title="Tutup chat"
                      aria-label="Tutup chat"
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border text-muted-foreground transition hover:bg-muted hover:text-foreground"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </>
                }
              />
            </div>
          </div>
        </>
      )}

      <div
        className={`fixed right-4 z-50 flex flex-col items-end gap-2 ${mobileBottomClass} lg:bottom-6 lg:right-6 lg:flex-row lg:items-center`}
      >
        {!isOpen && !isFabMenuOpen && (
          <span
            aria-hidden="true"
            data-nata-fab-bubble
            data-state={bubbleVisible ? "visible" : "hidden"}
            className={`${
              bubbleVisible ? "nata-fab-bubble" : "nata-fab-bubble-hidden"
            } pointer-events-none relative inline-flex items-center gap-1.5 whitespace-nowrap rounded-2xl border border-emerald-500/40 bg-card px-3 py-1.5 text-xs font-medium text-foreground shadow-lg`}
          >
            <Sparkles className="h-3.5 w-3.5 shrink-0 text-emerald-500" />
            Ask Nata AI
            <span className="absolute -bottom-1 right-5 h-2.5 w-2.5 rotate-45 border-b border-r border-emerald-500/40 bg-card lg:hidden" />
            <span className="absolute -right-1 top-1/2 hidden h-2.5 w-2.5 -translate-y-1/2 rotate-45 border-r border-t border-emerald-500/40 bg-card lg:block" />
          </span>
        )}

        <button
          type="button"
          onClick={toggleWidget}
          aria-label={isOpen ? "Tutup Nata AI" : "Buka Nata AI"}
          aria-expanded={isOpen}
          title={isOpen ? "Tutup Nata AI" : "Buka Nata AI"}
          className={`relative flex h-13 w-13 shrink-0 items-center justify-center overflow-hidden rounded-full border-[3px] border-emerald-500 bg-card shadow-lg transition hover:scale-105 active:scale-95 ${isOpen || isFabMenuOpen ? "hidden lg:flex" : ""} ${isOpen ? "ring-4 ring-emerald-500/25" : ""} lg:h-14 lg:w-14`}
        >
          <NataBuddyAvatar
            config={buddyConfig}
            mood={fabVisual.mood}
            aiState={aiState}
            reaction={fabVisual.reaction}
            idleMicro={fabVisual.idleMicro}
            tight
          />
        </button>
      </div>
    </>
  );
}
