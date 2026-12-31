"use client";

import { useEffect, useState, type CSSProperties } from "react";

const MOBILE_QUERY = "(max-width: 639px)";

type KeyboardViewportState = {
  keyboardOpen: boolean;
  top: number;
  bottom: number;
};

/**
 * Mendeteksi keyboard virtual di HP lewat visualViewport ketika user fokus ke
 * composer Nata. Widget floating lalu menempel tepat di atas keyboard.
 */
export function useMobileKeyboardViewport(enabled: boolean) {
  const [isMobile, setIsMobile] = useState(false);
  const [composerFocused, setComposerFocused] = useState(false);
  const [viewport, setViewport] = useState<KeyboardViewportState>({
    keyboardOpen: false,
    top: 8,
    bottom: 0,
  });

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

    const onFocusIn = (event: FocusEvent) => {
      if (isComposer(event.target)) setComposerFocused(true);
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
    const shouldTrack = enabled && isMobile && composerFocused && Boolean(vv);
    if (!shouldTrack || !vv) {
      queueMicrotask(() =>
        setViewport({ keyboardOpen: false, top: 8, bottom: 0 })
      );
      return;
    }

    const update = () => {
      const layoutHeight = window.innerHeight;
      const bottomInset = Math.max(
        0,
        Math.round(layoutHeight - (vv.height + vv.offsetTop))
      );
      const top = Math.max(4, Math.round(vv.offsetTop + 8));
      setViewport({ keyboardOpen: true, top, bottom: bottomInset });
    };
    queueMicrotask(update);
    vv.addEventListener("resize", update);
    vv.addEventListener("scroll", update);
    window.addEventListener("resize", update);
    return () => {
      vv.removeEventListener("resize", update);
      vv.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [enabled, isMobile, composerFocused]);

  const keyboardOpen =
    enabled && isMobile && composerFocused && viewport.keyboardOpen;
  const style: CSSProperties | undefined = keyboardOpen
    ? {
        top: `${viewport.top}px`,
        bottom: `${viewport.bottom}px`,
        height: "auto",
      }
    : undefined;

  return { keyboardOpen, style };
}
