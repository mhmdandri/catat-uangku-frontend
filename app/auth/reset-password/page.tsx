import ResetPasswordForm from "@/components/auth/ResetPasswordForm";
import type { Metadata } from "next";
import React, { Suspense } from "react";
import { siteConfig } from "@/lib/site";

export const metadata: Metadata = {
  title: "Reset Password",
  description: `Atur ulang password akun ${siteConfig.name} Anda.`,
  robots: {
    index: false,
    follow: false,
  },
};

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={null}>
      <ResetPasswordForm />
    </Suspense>
  );
}
