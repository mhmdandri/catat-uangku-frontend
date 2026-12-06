import CompleteProfileForm from "@/components/auth/CompleteProfileForm";
import type { Metadata } from "next";
import React, { Suspense } from "react";
import { siteConfig } from "@/lib/site";

export const metadata: Metadata = {
  title: "Lengkapi Akun",
  description: `Atur username dan password akun ${siteConfig.name} Anda.`,
  robots: {
    index: false,
    follow: false,
  },
};

export default function CompleteProfilePage() {
  return (
    <Suspense fallback={null}>
      <CompleteProfileForm />
    </Suspense>
  );
}
