"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  AlertCircle,
  CheckCircle,
  LoaderIcon,
  Mail,
  Send,
} from "lucide-react";
import { post } from "@/lib/axios";
import { toastError, toastSuccess } from "@/lib/toast";
import { getFriendlyErrorMessage } from "@/lib/errorMessages";
import BackLink from "./BackLink";
import BrandHeader from "./BrandHeader";
import IllustrationPanel from "./IllustrationPanel";

type VerifyStatus = "verifying" | "success" | "error" | "missing";

const VerifyEmailView: React.FC = () => {
  const searchParams = useSearchParams();
  const token = (searchParams.get("token") ?? "").trim();

  const [status, setStatus] = useState<VerifyStatus>(
    token ? "verifying" : "missing"
  );
  const [prevToken, setPrevToken] = useState(token);
  const [message, setMessage] = useState("");
  const [resendEmail, setResendEmail] = useState("");
  const [isResending, setIsResending] = useState(false);
  const [resendSent, setResendSent] = useState(false);
  const verifiedOnceRef = useRef(false);

  if (prevToken !== token) {
    setPrevToken(token);
    setStatus(token ? "verifying" : "missing");
  }

  useEffect(() => {
    if (!token) {
      return;
    }
    if (verifiedOnceRef.current) return;
    verifiedOnceRef.current = true;

    let cancelled = false;

    post<{ message: string }, { token: string }>("/auth/verify-email", {
      token,
    })
      .then((res) => {
        if (cancelled) return;
        setStatus("success");
        setMessage(
          res?.message || "Email Anda berhasil diverifikasi. Silakan masuk."
        );
        toastSuccess("Email berhasil diverifikasi");
      })
      .catch((error) => {
        if (cancelled) return;
        const friendly = getFriendlyErrorMessage(error, {
          context: "auth-verify-email",
          fallback:
            "Tautan verifikasi tidak valid atau sudah kedaluwarsa. Silakan kirim ulang email verifikasi.",
        });
        setStatus("error");
        setMessage(friendly);
      });

    return () => {
      cancelled = true;
    };
  }, [token]);

  const handleResend = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = resendEmail.trim();
    if (!cleaned || isResending) return;

    setIsResending(true);
    try {
      const res = await post<{ message: string }, { email: string }>(
        "/auth/resend-verification",
        { email: cleaned }
      );
      setResendSent(true);
      toastSuccess(
        res?.message ||
          "Jika email terdaftar dan belum diverifikasi, tautan verifikasi baru telah dikirim."
      );
    } catch (error) {
      toastError(
        getFriendlyErrorMessage(error, {
          context: "auth-resend-verification",
          fallback: "Gagal mengirim ulang email verifikasi. Silakan coba lagi.",
        })
      );
    } finally {
      setIsResending(false);
    }
  };

  return (
    <div className="min-h-dvh bg-white dark:bg-zinc-950 transition-colors">
      <div className="flex min-h-dvh w-full">
        <div className="flex w-full flex-col justify-center px-4 sm:px-6 py-10 sm:py-6 lg:w-1/2 lg:px-16">
          <div className="mx-auto w-full max-w-md">
            <BackLink />
            <BrandHeader />

            {status === "verifying" && (
              <div className="rounded-xl border border-border bg-card p-6 text-center">
                <div className="mb-4 flex justify-center">
                  <div className="rounded-full bg-emerald-500/10 p-3">
                    <LoaderIcon className="h-10 w-10 animate-spin text-emerald-500" />
                  </div>
                </div>
                <h1 className="text-xl font-semibold text-foreground">
                  Memverifikasi Email...
                </h1>
                <p className="mt-2 text-sm text-muted-foreground">
                  Mohon tunggu sebentar, kami sedang memproses verifikasi akun
                  Anda.
                </p>
              </div>
            )}

            {status === "success" && (
              <div className="rounded-xl border border-border bg-card p-6 text-center">
                <div className="mb-4 flex justify-center">
                  <div className="rounded-full bg-emerald-500/10 p-3">
                    <CheckCircle className="h-10 w-10 text-emerald-500" />
                  </div>
                </div>
                <h1 className="text-xl font-semibold text-foreground">
                  Email Berhasil Diverifikasi
                </h1>
                <p className="mt-2 text-sm text-muted-foreground">{message}</p>
                <Link
                  href="/auth?sign=login"
                  className="mt-5 inline-flex w-full items-center justify-center rounded-lg bg-emerald-600 py-3 text-sm font-medium text-white transition hover:bg-emerald-700"
                >
                  Masuk Sekarang
                </Link>
              </div>
            )}

            {(status === "error" || status === "missing") && (
              <div className="rounded-xl border border-border bg-card p-6">
                <div className="mb-4 flex justify-center">
                  <div className="rounded-full bg-amber-500/10 p-3">
                    <AlertCircle className="h-10 w-10 text-amber-500" />
                  </div>
                </div>
                <h1 className="text-center text-xl font-semibold text-foreground">
                  {status === "missing"
                    ? "Link Verifikasi Tidak Lengkap"
                    : "Verifikasi Email Gagal"}
                </h1>
                <p className="mt-2 text-center text-sm text-muted-foreground">
                  {status === "missing"
                    ? "Token verifikasi tidak ditemukan pada tautan ini. Masukkan email Anda di bawah untuk mengirim ulang tautan verifikasi."
                    : message}
                </p>

                <form onSubmit={handleResend} className="mt-6 space-y-3">
                  <div>
                    <label
                      htmlFor="resend-verify-email"
                      className="mb-1.5 block text-sm text-gray-700 dark:text-zinc-200"
                    >
                      Kirim Ulang Email Verifikasi
                    </label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400 dark:text-zinc-500" />
                      <input
                        id="resend-verify-email"
                        type="email"
                        required
                        value={resendEmail}
                        onChange={(e) => setResendEmail(e.target.value)}
                        placeholder="nama@email.com"
                        disabled={isResending}
                        className="w-full rounded-lg border border-gray-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 py-2.5 pl-9 pr-3 text-sm transition focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
                      />
                    </div>
                  </div>
                  <button
                    type="submit"
                    disabled={isResending || !resendEmail.trim()}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-600 py-2.5 text-sm font-medium text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-70"
                  >
                    {isResending ? (
                      <>
                        <LoaderIcon className="h-4 w-4 animate-spin" />
                        Mengirim...
                      </>
                    ) : (
                      <>
                        <Send className="h-4 w-4" />
                        Kirim Ulang Tautan Verifikasi
                      </>
                    )}
                  </button>
                  {resendSent && (
                    <p className="text-center text-xs text-emerald-600 dark:text-emerald-400">
                      Silakan periksa kotak masuk atau folder spam email Anda.
                    </p>
                  )}
                </form>

                <Link
                  href="/auth?sign=login"
                  className="mt-4 inline-flex w-full items-center justify-center rounded-lg border border-border py-2.5 text-sm font-medium text-foreground transition hover:bg-muted"
                >
                  Kembali ke Halaman Masuk
                </Link>
              </div>
            )}
          </div>
        </div>
        <IllustrationPanel />
      </div>
    </div>
  );
};

export default VerifyEmailView;
