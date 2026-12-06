"use client";

import { Suspense, useEffect } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { BProgress, getAnchorProperty, isSameURL } from "@bprogress/core";
import { useLoadingStore } from "@/store/useLoadingStore";

function ProgressBarTracker() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const isLoading = useLoadingStore((state) => state.isLoading);

  useEffect(() => {
    BProgress.configure({
      showSpinner: false,
      trickleSpeed: 150,
    });
  }, []);

  useEffect(() => {
    BProgress.done();
  }, [pathname, searchParams]);

  useEffect(() => {
    if (isLoading) {
      BProgress.start();
    } else {
      BProgress.done();
    }
  }, [isLoading]);

  useEffect(() => {
    const handleDocumentClick = (event: MouseEvent) => {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }

      const target = event.target as HTMLElement | null;
      const anchor = target?.closest("a");
      if (!anchor) return;

      const href = anchor.getAttribute("href");
      if (!href || href.startsWith("#")) return;

      const anchorTarget = getAnchorProperty(anchor, "target");
      if (anchorTarget && anchorTarget !== "_self") return;
      if (anchor.hasAttribute("download")) return;

      try {
        const targetUrl = new URL(anchor.href, window.location.href);
        if (targetUrl.origin !== window.location.origin) return;
        const currentUrl = new URL(window.location.href);
        if (isSameURL(targetUrl, currentUrl)) return;
        BProgress.start();
      } catch {
        // Ignore invalid URLs
      }
    };

    document.addEventListener("click", handleDocumentClick);
    return () => {
      document.removeEventListener("click", handleDocumentClick);
    };
  }, []);

  return null;
}

export function ProgressBarProvider() {
  return (
    <Suspense fallback={null}>
      <ProgressBarTracker />
    </Suspense>
  );
}
