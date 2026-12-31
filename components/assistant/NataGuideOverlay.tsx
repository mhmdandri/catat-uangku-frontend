"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { usePathname } from "next/navigation";
import { Sparkles, X } from "lucide-react";
import { getGuideFlow, getGuideSteps } from "@/lib/guideFlows";
import { useGuideStore } from "@/store/useGuideStore";
import { useAssistantStore } from "@/store/useAssistantStore";

type Rect = { top: number; left: number; width: number; height: number };

function findVisibleTarget(target: string): HTMLElement | null {
  const nodes = Array.from(
    document.querySelectorAll<HTMLElement>(`[data-guide-target="${target}"]`)
  );
  for (const node of nodes) {
    const rect = node.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) return node;
  }
  return null;
}

export function NataGuideOverlay() {
  const activeFlowId = useGuideStore((s) => s.activeFlowId);
  const stepIndex = useGuideStore((s) => s.stepIndex);
  const startedAt = useGuideStore((s) => s.startedAt);
  const nextStep = useGuideStore((s) => s.nextStep);
  const stopGuide = useGuideStore((s) => s.stopGuide);
  const startGuide = useGuideStore((s) => s.startGuide);
  const pathname = usePathname();
  const [rect, setRect] = useState<Rect | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const targetRef = useRef<HTMLElement | null>(null);
  const modalOpenRef = useRef(false);
  const pointerHandledRef = useRef<{ stepKey: string; at: number } | null>(
    null
  );

  const flow = getGuideFlow(activeFlowId);
  const isMobileViewport =
    typeof window !== "undefined" &&
    window.matchMedia("(max-width: 1023px)").matches;
  const steps = flow ? getGuideSteps(flow, isMobileViewport) : [];
  const activeStepIndex = Math.min(
    stepIndex,
    Math.max(0, steps.length - 1)
  );
  const step = steps[activeStepIndex] ?? null;
  const isLastStep = Boolean(steps.length && activeStepIndex >= steps.length - 1);

  // Jika user berada di langkah lanjutan lalu pindah ke menu lain sebelum
  // menekan target terakhir, panduan diulang dari langkah 1/2. Hanya bereaksi
  // saat pathname benar-benar berubah, agar navigasi ke halaman target
  // (mis. klik menu Laporan) tidak salah dianggap pindah menu.
  const prevPathnameRef = useRef(pathname);
  useEffect(() => {
    const prev = prevPathnameRef.current;
    prevPathnameRef.current = pathname;
    if (prev === pathname) return;
    if (!flow || !step || activeStepIndex === 0 || !step.route) return;
    if (!pathname.startsWith(step.route)) {
      startGuide(flow.id);
    }
  }, [pathname, flow, step, activeStepIndex, startGuide]);

  // Tutup floating widget Nata selama panduan aktif agar tidak menutupi
  // highlight/target yang sedang disorot.
  useEffect(() => {
    if (!activeFlowId) return;
    useAssistantStore.getState().setWidgetOpen(false);
  }, [activeFlowId]);

  // Panduan kedaluwarsa otomatis agar tidak nyangkut di sesi lama.
  useEffect(() => {
    if (!activeFlowId || !startedAt) return;
    const remaining = 90_000 - (Date.now() - startedAt);
    if (remaining <= 0) {
      stopGuide();
      return;
    }
    const timer = window.setTimeout(() => stopGuide(), remaining);
    return () => window.clearTimeout(timer);
  }, [activeFlowId, startedAt, stopGuide]);

  useEffect(() => {
    targetRef.current = null;
    if (!activeFlowId || !step) return;

    const syncTarget = () => {
      const modalNodes = document.querySelectorAll<HTMLElement>(
        '[data-guide-modal], [data-slot="dialog-content"], [data-slot="sheet-content"]'
      );
      let modalVisible = false;
      for (const modalNode of modalNodes) {
        if (modalNode.getAttribute("aria-label") === "Pindai struk dengan kamera") {
          continue;
        }
        const mr = modalNode.getBoundingClientRect();
        if (mr.width > 0 && mr.height > 0) {
          modalVisible = true;
          break;
        }
      }
      if (modalVisible !== modalOpenRef.current) {
        modalOpenRef.current = modalVisible;
        setModalOpen(modalVisible);
      }

      const node = findVisibleTarget(step.target);
      if (node !== targetRef.current) {
        targetRef.current = node;
        if (node) {
          const nr = node.getBoundingClientRect();
          if (nr.top < 0 || nr.bottom > window.innerHeight) {
            node.scrollIntoView({ block: "center", behavior: "smooth" });
          }
        }
      }
      if (!node) {
        setRect(null);
        return;
      }
      const r = node.getBoundingClientRect();
      setRect((prev) => {
        const next = {
          top: Math.round(r.top),
          left: Math.round(r.left),
          width: Math.round(r.width),
          height: Math.round(r.height),
        };
        if (
          prev &&
          prev.top === next.top &&
          prev.left === next.left &&
          prev.width === next.width &&
          prev.height === next.height
        ) {
          return prev;
        }
        return next;
      });
    };

    const raf = window.requestAnimationFrame(syncTarget);
    const interval = window.setInterval(syncTarget, 200);
    window.addEventListener("resize", syncTarget);
    window.addEventListener("scroll", syncTarget, true);

    return () => {
      window.cancelAnimationFrame(raf);
      window.clearInterval(interval);
      window.removeEventListener("resize", syncTarget);
      window.removeEventListener("scroll", syncTarget, true);
    };
  }, [activeFlowId, step]);

  // Klik/tap pada elemen target = lanjut ke langkah berikutnya (atau selesai).
  // Gunakan pointerdown (capture) karena beberapa trigger (mis. dropdown Radix)
  // membuka menu di pointerdown sehingga event click tidak selalu sampai.
  useEffect(() => {
    if (!activeFlowId || !step) return;
    const stepKey = `${activeFlowId}-${activeStepIndex}-${step.target}`;
    const advance = () => {
      if (isLastStep) {
        stopGuide();
      } else {
        nextStep();
      }
    };
    const matchesTarget = (event: Event) => {
      const el = event.target as HTMLElement | null;
      return Boolean(
        el?.closest<HTMLElement>(`[data-guide-target="${step.target}"]`)
      );
    };
    const onPointerDown = (event: PointerEvent) => {
      if (event.button !== 0 || !matchesTarget(event)) return;
      pointerHandledRef.current = { stepKey, at: Date.now() };
      advance();
    };
    const onClick = (event: MouseEvent) => {
      if (!matchesTarget(event)) return;
      const handled = pointerHandledRef.current;
      if (
        handled &&
        handled.stepKey === stepKey &&
        Date.now() - handled.at < 800
      ) {
        return;
      }
      advance();
    };
    document.addEventListener("pointerdown", onPointerDown, true);
    document.addEventListener("click", onClick, true);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown, true);
      document.removeEventListener("click", onClick, true);
    };
  }, [activeFlowId, step, activeStepIndex, isLastStep, nextStep, stopGuide]);

  if (!flow || !step || !activeFlowId) return null;

  return (
    <>
      {rect && (
        <div
          aria-hidden="true"
          data-guide-highlight={step.target}
          className="pointer-events-none fixed z-[80] rounded-xl ring-2 ring-emerald-500 shadow-[0_0_0_4px_rgba(16,185,129,0.22)] transition-all duration-200 animate-pulse motion-reduce:animate-none"
          style={{
            top: rect.top - 4,
            left: rect.left - 4,
            width: rect.width + 8,
            height: rect.height + 8,
          }}
        />
      )}

      {rect && (
        <div
          key={`${activeFlowId}-${activeStepIndex}-${step.target}`}
          aria-hidden="true"
          data-guide-pointer={step.target}
          className="nata-guide-pointer pointer-events-none fixed z-[86] -ml-[4.5px] -mt-[3px]"
          style={
            {
              "--guide-from-x": `${Math.round(window.innerWidth / 2)}px`,
              "--guide-from-y": `${Math.round(window.innerHeight / 2)}px`,
              "--guide-to-x": `${rect.left + rect.width / 2}px`,
              "--guide-to-y": `${rect.top + rect.height / 2}px`,
            } as CSSProperties
          }
        >
          <div className="relative motion-reduce:animate-none motion-safe:animate-[nata-guide-pointer-bob_1.1s_ease-in-out_0.8s_infinite]">
            <span className="absolute left-[3px] top-[2px] h-6 w-6 -translate-x-1/2 -translate-y-1/2 rounded-full bg-emerald-400/35 animate-ping motion-reduce:animate-none" />
            <svg
              viewBox="0 0 24 24"
              className="relative h-9 w-9 drop-shadow-[0_3px_6px_rgba(0,0,0,0.35)]"
            >
              <path
                d="M3 2l16 8.2-7.2 1.7-3.6 6.8L3 2z"
                fill="#ffffff"
                stroke="#059669"
                strokeWidth="1.6"
                strokeLinejoin="round"
              />
            </svg>
          </div>
        </div>
      )}

      <div
        role="status"
        aria-live="polite"
        data-guide-banner
        className={`fixed z-[85] flex items-center gap-2 rounded-full border border-emerald-500/40 bg-card/95 px-3 py-2 text-xs font-medium text-foreground shadow-xl backdrop-blur ${
          modalOpen
            ? "top-[calc(env(safe-area-inset-top)+0.5rem)] left-3 max-w-[min(calc(100vw-1.5rem),340px)] translate-x-0 lg:top-auto lg:bottom-6 lg:left-6"
            : "top-[calc(env(safe-area-inset-top)+4.5rem)] left-1/2 max-w-[calc(100vw-1.5rem)] -translate-x-1/2 lg:top-24"
        }`}
      >
        <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-500">
          <Sparkles className="h-3.5 w-3.5" />
        </span>
        <span className="truncate">
          <span className="text-muted-foreground">
            Langkah {activeStepIndex + 1}/{steps.length} ·{" "}
          </span>
          {step.label}
        </span>
        <button
          type="button"
          onClick={stopGuide}
          aria-label="Lewati panduan"
          className="ml-1 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-muted-foreground transition hover:bg-muted hover:text-foreground"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    </>
  );
}
