"use client";
import { post } from "@/lib/axios";
import { toastError, toastSuccess } from "@/lib/toast";
import axios from "axios";
import { CheckCircle, LoaderIcon, Mail } from "lucide-react";
import React, { useState } from "react";
interface DialogForgetPwdProps {
  open: boolean;
  onClose: () => void;
}
const DialogForgetPwd: React.FC<DialogForgetPwdProps> = ({ open, onClose }) => {
  const [resetEmailSent, setResetEmailSent] = useState(false);
  const [forgotPasswordEmail, setForgotPasswordEmail] = useState("");
  const [loading, setLoading] = useState(false);

  const handleClose = () => {
    if (loading) return;
    setResetEmailSent(false);
    setForgotPasswordEmail("");
    onClose();
  };

  if (!open) return null;
  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    setLoading(true);
    try {
      await post<{ message: string }, { email: string }>(
        "/auth/forgot-password",
        { email: forgotPasswordEmail.trim() }
      );
      setResetEmailSent(true);
      toastSuccess("Instruksi reset password telah diproses");
    } catch (error) {
      if (axios.isAxiosError(error)) {
        const message =
          (error.response?.data as { error?: string })?.error ??
          "Gagal mengirim reset password";
        toastError(message);
      } else {
        toastError("Gagal mengirim reset password");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4 py-6 sm:p-6">
        <div className="w-full max-w-sm sm:max-w-md rounded-xl bg-background text-foreground border border-border shadow-lg p-5 sm:p-6">
          {!resetEmailSent ? (
            <>
              <div className="mb-4 sm:mb-5">
                <h3 className="text-xl sm:text-2xl font-semibold">
                  Lupa Password?
                </h3>
                <p className="mt-2 text-sm sm:text-base text-muted-foreground">
                  Masukkan email yang terdaftar dan kami akan mengirimkan link
                  untuk reset password Anda.
                </p>
              </div>
              <form onSubmit={handleForgotPassword} className="space-y-4">
                <div>
                  <label className="mb-2 block text-sm font-medium text-foreground">
                    Email
                  </label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" />
                    <input
                      type="email"
                      value={forgotPasswordEmail}
                      onChange={(e) => setForgotPasswordEmail(e.target.value)}
                      className="w-full rounded-lg border border-input bg-background text-foreground py-3 pl-10 pr-4 text-sm sm:text-base placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
                      placeholder="nama@email.com"
                      disabled={loading}
                      required
                    />
                  </div>
                </div>
                <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row">
                  <button
                    type="button"
                    onClick={handleClose}
                    disabled={loading}
                    className="w-full sm:flex-1 rounded-lg border border-input bg-background px-4 py-3 text-sm font-medium text-foreground transition hover:bg-muted-foreground/5 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={loading}
                    className="flex w-full sm:flex-1 items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 py-3 text-sm font-medium text-primary-foreground transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-70"
                  >
                    {loading && <LoaderIcon className="h-4 w-4 animate-spin" />}
                    {loading ? "Mengirim..." : "Kirim Link Reset"}
                  </button>
                </div>
              </form>
            </>
          ) : (
            <div className="text-center">
              <div className="mb-4 flex justify-center">
                <div className="rounded-full bg-emerald-500/10 p-3">
                  <CheckCircle className="h-10 w-10 sm:h-12 sm:w-12 text-emerald-500" />
                </div>
              </div>
              <h3 className="mb-2 text-xl sm:text-2xl font-semibold">
                Permintaan Terkirim!
              </h3>
              <p className="text-sm sm:text-base text-muted-foreground">
                Jika email{" "}
                <span className="font-medium text-emerald-600 break-all">
                  {forgotPasswordEmail}
                </span>{" "}
                terdaftar, link reset password telah dikirimkan.
              </p>
              <p className="mt-3 sm:mt-4 text-sm text-muted-foreground">
                Silakan cek inbox atau folder spam Anda.
              </p>
              <button
                type="button"
                onClick={handleClose}
                className="mt-5 w-full rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-medium text-primary-foreground transition hover:bg-emerald-700"
              >
                Tutup
              </button>
            </div>
          )}
        </div>
      </div>
    </>
  );
};

export default DialogForgetPwd;
