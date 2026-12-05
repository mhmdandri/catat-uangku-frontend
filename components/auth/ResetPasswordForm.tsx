"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import axios from "axios";
import { CheckCircle, Eye, EyeOff, LoaderIcon, Lock } from "lucide-react";
import { post } from "@/lib/axios";
import { toastError, toastSuccess } from "@/lib/toast";
import BackLink from "./BackLink";
import BrandHeader from "./BrandHeader";
import IllustrationPanel from "./IllustrationPanel";

const ResetPasswordForm: React.FC = () => {
  const searchParams = useSearchParams();
  const token = (searchParams.get("token") ?? "").trim();

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [isSuccess, setIsSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setErrorMessage("");

    if (!token) {
      setErrorMessage("Token reset password tidak ditemukan.");
      return;
    }
    if (newPassword.length < 6) {
      setErrorMessage("Password minimal 6 karakter.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setErrorMessage("Password dan konfirmasi password tidak sama.");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await post<
        { message: string },
        { token: string; new_password: string; confirm_password: string }
      >("/auth/reset-password", {
        token,
        new_password: newPassword,
        confirm_password: confirmPassword,
      });
      toastSuccess(res.message || "Password berhasil direset");
      setIsSuccess(true);
    } catch (error) {
      const message = axios.isAxiosError(error)
        ? (error.response?.data as { error?: string })?.error ??
          "Gagal mereset password"
        : "Gagal mereset password";
      setErrorMessage(message);
      toastError(message);
    } finally {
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

            {!token ? (
              <div className="rounded-xl border border-border bg-card p-6">
                <h1 className="text-xl font-semibold text-foreground">
                  Link Reset Tidak Valid
                </h1>
                <p className="mt-2 text-sm text-muted-foreground">
                  Token reset password tidak ditemukan atau link tidak lengkap.
                  Silakan ajukan ulang permintaan lupa password.
                </p>
                <Link
                  href="/auth?sign=login"
                  className="mt-5 inline-flex w-full items-center justify-center rounded-lg bg-emerald-600 py-3 text-sm font-medium text-white transition hover:bg-emerald-700"
                >
                  Kembali ke Halaman Masuk
                </Link>
              </div>
            ) : isSuccess ? (
              <div className="rounded-xl border border-border bg-card p-6 text-center">
                <div className="mb-4 flex justify-center">
                  <div className="rounded-full bg-emerald-500/10 p-3">
                    <CheckCircle className="h-10 w-10 text-emerald-500" />
                  </div>
                </div>
                <h1 className="text-xl font-semibold text-foreground">
                  Password Berhasil Direset
                </h1>
                <p className="mt-2 text-sm text-muted-foreground">
                  Password akun Anda telah diperbarui. Silakan masuk dengan
                  password baru Anda.
                </p>
                <Link
                  href="/auth?sign=login"
                  className="mt-5 inline-flex w-full items-center justify-center rounded-lg bg-emerald-600 py-3 text-sm font-medium text-white transition hover:bg-emerald-700"
                >
                  Masuk Sekarang
                </Link>
              </div>
            ) : (
              <>
                <div className="mb-6">
                  <h1 className="text-2xl sm:text-3xl font-semibold text-zinc-900 dark:text-zinc-100">
                    Atur Password Baru
                  </h1>
                  <p className="mt-2 text-sm sm:text-base text-gray-600 dark:text-zinc-400">
                    Masukkan password baru minimal 6 karakter untuk akun Anda.
                  </p>
                </div>

                <form onSubmit={handleSubmit} className="space-y-4">
                  <div>
                    <label
                      htmlFor="new-password"
                      className="mb-2 block text-sm text-gray-700 dark:text-zinc-200"
                    >
                      Password Baru
                    </label>
                    <div className="relative">
                      <Lock className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400 dark:text-zinc-500" />
                      <input
                        id="new-password"
                        type={showNewPassword ? "text" : "password"}
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        className="w-full rounded-lg border border-gray-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 py-3 pl-10 pr-12 transition focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
                        placeholder="Minimal 6 karakter"
                        disabled={isSubmitting}
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowNewPassword((v) => !v)}
                        disabled={isSubmitting}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:text-zinc-500 dark:hover:text-zinc-300"
                        aria-label="Toggle password visibility"
                      >
                        {showNewPassword ? (
                          <EyeOff className="h-5 w-5" />
                        ) : (
                          <Eye className="h-5 w-5" />
                        )}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="confirm-password"
                      className="mb-2 block text-sm text-gray-700 dark:text-zinc-200"
                    >
                      Konfirmasi Password Baru
                    </label>
                    <div className="relative">
                      <Lock className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400 dark:text-zinc-500" />
                      <input
                        id="confirm-password"
                        type={showConfirmPassword ? "text" : "password"}
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        className="w-full rounded-lg border border-gray-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 py-3 pl-10 pr-12 transition focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
                        placeholder="Ulangi password baru"
                        disabled={isSubmitting}
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmPassword((v) => !v)}
                        disabled={isSubmitting}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:text-zinc-500 dark:hover:text-zinc-300"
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
                    disabled={isSubmitting}
                    className="flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-600 py-3 text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-70"
                  >
                    {isSubmitting && (
                      <LoaderIcon className="h-4 w-4 animate-spin" />
                    )}
                    {isSubmitting ? "Menyimpan..." : "Reset Password"}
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

export default ResetPasswordForm;
