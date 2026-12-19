import VerifyEmailView from "@/components/auth/VerifyEmailView";
import type { Metadata } from "next";
import React, { Suspense } from "react";
import { siteConfig } from "@/lib/site";

export const metadata: Metadata = {
  title: "Verifikasi Email",
  description: `Verifikasi alamat email akun ${siteConfig.name} Anda.`,
  robots: {
    index: false,
    follow: false,
  },
};

export default function VerifyEmailPage() {
  return (
    <Suspense fallback={null}>
      <VerifyEmailView />
    </Suspense>
  );
}
