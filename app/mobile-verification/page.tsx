"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import TurnstileWidget, { TURNSTILE_SITE_KEY } from "@/components/auth/TurnstileWidget";

function send(token: string) {
  const bridge = window as Window & { ReactNativeWebView?: { postMessage: (value: string) => void } };
  bridge.ReactNativeWebView?.postMessage(token);
}

function Challenge() {
  const action = useSearchParams().get("action") === "signup" ? "signup" : "login";
  if (!TURNSTILE_SITE_KEY) return <p>Verifikasi belum dikonfigurasi.</p>;
  return <TurnstileWidget action={action} onToken={send} />;
}

export default function MobileVerification() {
  return <Suspense fallback={null}><Challenge /></Suspense>;
}
