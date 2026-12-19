"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { BProgress } from "@bprogress/core";
import { Eye, EyeOff, LoaderIcon, Lock, Mail, User } from "lucide-react";
import { toastError, toastSuccess } from "@/lib/toast";
import { getFriendlyErrorMessage } from "@/lib/errorMessages";
import BackLink from "./BackLink";
import BrandHeader from "./BrandHeader";
import IllustrationPanel from "./IllustrationPanel";

type SetupInfo = {
  name: string;
  email: string;
  picture?: string;
};

const CompleteProfileForm: React.FC = () => {
  const [isLoadingSetup, setIsLoadingSetup] = useState(true);
  const [setupError, setSetupError] = useState<{
    message: string;
    isConflict: boolean;
  } | null>(null);

  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isRedirecting, setIsRedirecting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const submittingRef = useRef(false);
  const isBusy = isSubmitting || isRedirecting;

  useEffect(() => {
    let cancelled = false;
    const loadSetupInfo = async () => {
      setIsLoadingSetup(true);
      BProgress.start();
      try {
        const res = await fetch("/api/auth/google/setup", {
          method: "GET",
          cache: "no-store",
          credentials: "include",
        });
        const data = (await res.json().catch(() => ({}))) as Partial<SetupInfo> & {
          error?: string;
        };

        if (!res.ok) {
          if (!cancelled) {
            setSetupError({
              message: getFriendlyErrorMessage(data?.error, {
                context: "auth-google-setup",
                status: res.status,
                fallback:
                  "Sesi pendaftaran Google tidak ditemukan atau telah kedaluwarsa.",
              }),
              isConflict: res.status === 409,
            });
          }
          return;
        }

        if (!cancelled) {
          setEmail(data.email ?? "");
          setName(data.name ?? "");
        }
      } catch {
        if (!cancelled) {
          setSetupError({
            message: "Gagal memuat data akun Google. Silakan coba lagi.",
            isConflict: false,
          });
        }
      } finally {
        if (!cancelled) {
          setIsLoadingSetup(false);
          BProgress.done();
        }
      }
    };

    void loadSetupInfo();
    return () => {
      cancelled = true;
    };
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submittingRef.current || isBusy) return;
    setErrorMessage("");

    const trimmedName = name.trim();
    if (!trimmedName) {
      setErrorMessage("Username / nama pengguna wajib diisi.");
      return;
    }
    if (trimmedName.length > 100) {
      setErrorMessage("Username / nama pengguna maksimal 100 karakter.");
      return;
    }
    if (password.length < 6) {
      setErrorMessage("Password minimal 6 karakter.");
      return;
    }
    if (password !== confirmPassword) {
      setErrorMessage("Password dan konfirmasi password tidak sama.");
      return;
    }

    submittingRef.current = true;
    setIsSubmitting(true);
    BProgress.start();
    try {
      const res = await fetch("/api/auth/google/complete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          name: trimmedName,
          password,
          confirm_password: confirmPassword,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
      };

      if (!res.ok) {
        const message = getFriendlyErrorMessage(data?.error, {
          context: "auth-google-setup",
          status: res.status,
          fallback: "Gagal menyelesaikan pendaftaran akun. Silakan coba lagi.",
        });
        toastError(message);
        BProgress.done();
        submittingRef.current = false;
        setIsSubmitting(false);
        if (res.status === 401 || res.status === 409) {
          setSetupError({
            message,
            isConflict: res.status === 409,
          });
          return;
        }
        setErrorMessage(message);
        return;
      }

      setIsSubmitting(false);
      setIsRedirecting(true);
      toastSuccess("Akun berhasil dibuat! Mengalihkan ke dashboard...");
      window.location.replace("/dashboard");
    } catch {
      const message = "Terjadi kesalahan. Silakan coba lagi.";
      setErrorMessage(message);
      toastError(message);
      BProgress.done();
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-dvh bg-white dark:bg-zinc-950 transition-colors">
      <div className="flex min-h-dvh w-full">
        <div className="flex w-full flex-col justify-center px-4 sm:px-6 py-10 sm:py-6 lg:w-1/2 lg:px-16">
          <div className="mx-auto w-full max-w-md">
            <BackLink />
            <BrandHeader />

            {isLoadingSetup ? (
              <div className="flex items-center gap-3 rounded-xl border border-border bg-card p-6 text-sm text-muted-foreground">
                <LoaderIcon className="h-5 w-5 animate-spin text-emerald-600" />
                <span>Menyiapkan informasi akun Google Anda...</span>
              </div>
            ) : setupError ? (
              <div className="rounded-xl border border-border bg-card p-6">
                <h1 className="text-xl font-semibold text-foreground">
                  {setupError.isConflict
                    ? "Akun Sudah Terdaftar"
                    : "Sesi Pendaftaran Tidak Valid"}
                </h1>
                <p className="mt-2 text-sm text-muted-foreground">
                  {setupError.message}
                </p>
                <Link
                  href="/auth?sign=login"
                  className="mt-5 inline-flex w-full items-center justify-center rounded-lg bg-emerald-600 py-3 text-sm font-medium text-white transition hover:bg-emerald-700"
                >
                  {setupError.isConflict
                    ? "Masuk Sekarang"
                    : "Kembali ke Halaman Masuk"}
                </Link>
              </div>
            ) : (
              <>
                <div className="mb-6">
                  <h1 className="text-2xl sm:text-3xl font-semibold text-zinc-900 dark:text-zinc-100">
                    Lengkapi Akun Anda
                  </h1>
                  <p className="mt-2 text-sm sm:text-base text-gray-600 dark:text-zinc-400">
                    Ini pertama kalinya Anda masuk dengan Google. Atur username
                    dan buat password untuk akun Anda.
                  </p>
                </div>

                <form onSubmit={handleSubmit} className="space-y-4">
                  <div>
                    <label
                      htmlFor="google-email"
                      className="mb-2 block text-sm text-gray-700 dark:text-zinc-200"
                    >
                      Email Google
                    </label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400 dark:text-zinc-500" />
                      <input
                        id="google-email"
                        type="email"
                        value={email}
                        readOnly
                        disabled
                        className="w-full cursor-not-allowed rounded-lg border border-gray-200 dark:border-zinc-800 bg-gray-50 dark:bg-zinc-900/60 text-zinc-600 dark:text-zinc-400 py-3 pl-10 pr-4"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="username"
                      className="mb-2 block text-sm text-gray-700 dark:text-zinc-200"
                    >
                      Username / Nama Pengguna
                    </label>
                    <div className="relative">
                      <User className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400 dark:text-zinc-500" />
                      <input
                        id="username"
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        maxLength={100}
                        className="w-full rounded-lg border border-gray-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 py-3 pl-10 pr-4 transition focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20 disabled:cursor-not-allowed disabled:opacity-60"
                        placeholder="Masukkan nama pengguna"
                        disabled={isBusy}
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="setup-password"
                      className="mb-2 block text-sm text-gray-700 dark:text-zinc-200"
                    >
                      Password
                    </label>
                    <div className="relative">
                      <Lock className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400 dark:text-zinc-500" />
                      <input
                        id="setup-password"
                        type={showPassword ? "text" : "password"}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="w-full rounded-lg border border-gray-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 py-3 pl-10 pr-12 transition focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20 disabled:cursor-not-allowed disabled:opacity-60"
                        placeholder="Minimal 6 karakter"
                        disabled={isBusy}
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        disabled={isBusy}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:text-zinc-500 dark:hover:text-zinc-300 disabled:cursor-not-allowed disabled:opacity-60"
                        aria-label="Toggle password visibility"
                      >
                        {showPassword ? (
                          <EyeOff className="h-5 w-5" />
                        ) : (
                          <Eye className="h-5 w-5" />
                        )}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="setup-confirm-password"
                      className="mb-2 block text-sm text-gray-700 dark:text-zinc-200"
                    >
                      Konfirmasi Password
                    </label>
                    <div className="relative">
                      <Lock className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400 dark:text-zinc-500" />
                      <input
                        id="setup-confirm-password"
                        type={showConfirmPassword ? "text" : "password"}
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        className="w-full rounded-lg border border-gray-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 py-3 pl-10 pr-12 transition focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20 disabled:cursor-not-allowed disabled:opacity-60"
                        placeholder="Ulangi password"
                        disabled={isBusy}
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmPassword((v) => !v)}
                        disabled={isBusy}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:text-zinc-500 dark:hover:text-zinc-300 disabled:cursor-not-allowed disabled:opacity-60"
                        aria-label="Toggle confirm password visibility"
                      >
                        {showConfirmPassword ? (
                          <EyeOff className="h-5 w-5" />
                        ) : (
                          <Eye className="h-5 w-5" />
                        )}
                      </button>
                    </div>
                  </div>

                  {errorMessage && (
                    <p className="text-sm font-medium text-red-500">
                      {errorMessage}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={isBusy}
                    aria-busy={isBusy}
                    className="flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-600 py-3 font-medium text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-70"
                  >
                    {isBusy && <LoaderIcon className="h-4 w-4 animate-spin" />}
                    {isRedirecting
                      ? "Mengalihkan ke dashboard..."
                      : isSubmitting
                      ? "Menyimpan..."
                      : "Simpan & Lanjutkan"}
                  </button>
                </form>
              </>
            )}
          </div>
        </div>
        <IllustrationPanel />
      </div>
    </div>
  );
};

export default CompleteProfileForm;
