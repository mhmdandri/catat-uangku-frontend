"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";

const MOBILE_QUERY = "(max-width: 639px)";

type KeyboardViewportState = {
  keyboardOpen: boolean;
  top: number;
  height: number;
};

/**
 * Mendeteksi keyboard virtual di HP lewat visualViewport ketika user fokus ke
 * composer Nata. Widget floating hanya menempel di atas keyboard bila keyboard
 * benar-benar terbuka (tinggi viewport menyusut / visualViewport terangkat),
 * bukan sekadar karena textarea masih fokus setelah keyboard ditutup.
 */
export function useMobileKeyboardViewport(enabled: boolean) {
  const [isMobile, setIsMobile] = useState(false);
  const [composerFocused, setComposerFocused] = useState(false);
  const [viewport, setViewport] = useState<KeyboardViewportState>({
    keyboardOpen: false,
    top: 8,
    height: 0,
  });
  const baselineHeightRef = useRef(0);

  useEffect(() => {
    const mq = window.matchMedia(MOBILE_QUERY);
    const update = () => setIsMobile(mq.matches);
    queueMicrotask(update);
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    if (!enabled) return;
    const isComposer = (target: EventTarget | null) =>
      target instanceof Element && Boolean(target.closest("[data-nata-composer]"));

    const currentVisibleHeight = () => {
      const vv = window.visualViewport;
      return Math.min(window.innerHeight, vv?.height ?? window.innerHeight);
    };

    const onFocusIn = (event: FocusEvent) => {
      if (!isComposer(event.target)) return;
      // Simpan tinggi layar sebelum keyboard muncul sebagai baseline.
      baselineHeightRef.current = currentVisibleHeight();
      setComposerFocused(true);
    };
    const onFocusOut = (event: FocusEvent) => {
      if (!isComposer(event.target)) return;
      requestAnimationFrame(() => {
        const active = document.activeElement;
        if (!isComposer(active)) setComposerFocused(false);
      });
    };

    document.addEventListener("focusin", onFocusIn);
    document.addEventListener("focusout", onFocusOut);
    return () => {
      document.removeEventListener("focusin", onFocusIn);
      document.removeEventListener("focusout", onFocusOut);
    };
  }, [enabled]);

  useEffect(() => {
    const vv = window.visualViewport;
    if (!enabled || !isMobile || !composerFocused) {
      queueMicrotask(() =>
        setViewport({ keyboardOpen: false, top: 8, height: 0 })
      );
      return;
    }

    const update = () => {
      const layoutHeight = window.innerHeight;
      const visualHeight = Math.max(1, Math.round(vv?.height ?? layoutHeight));
      const offsetTop = Math.max(0, Math.round(vv?.offsetTop ?? 0));
      const bottomInset = Math.max(
        0,
        Math.round(layoutHeight - (visualHeight + offsetTop))
      );
      const baseline = baselineHeightRef.current || layoutHeight;
      const heightDrop = Math.max(
        0,
        Math.round(baseline - Math.min(layoutHeight, visualHeight))
      );
      // Keyboard dianggap terbuka hanya jika viewport benar-benar menyusut
      // (Android resize layout) atau visual viewport terangkat (iOS inset).
      const keyboardOpen = bottomInset > 80 || heightDrop > 100;
      const top = Math.max(4, offsetTop + 8);
      // Gunakan tinggi eksplisit dari visualViewport, bukan hanya bottom, agar
      // composer tidak pernah tertutup toolbar keyboard di Android.
      const height = Math.max(240, visualHeight - 16);
      setViewport({ keyboardOpen, top, height });
    };

    queueMicrotask(update);
    vv?.addEventListener("resize", update);
    vv?.addEventListener("scroll", update);
    window.addEventListener("resize", update);
    return () => {
      vv?.removeEventListener("resize", update);
      vv?.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [enabled, isMobile, composerFocused]);

  const keyboardOpen =
    enabled && isMobile && composerFocused && viewport.keyboardOpen;
  const style: CSSProperties | undefined = keyboardOpen
    ? {
        top: `${viewport.top}px`,
        bottom: "auto",
        height: `${viewport.height}px`,
      }
    : undefined;

  return { keyboardOpen, style };
}
