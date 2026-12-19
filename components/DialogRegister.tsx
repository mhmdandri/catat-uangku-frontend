import { CheckCircle, LoaderIcon, MailCheck, Send } from "lucide-react";
import React, { useEffect, useState } from "react";
import { post } from "@/lib/axios";
import { toastError, toastSuccess } from "@/lib/toast";
import { getFriendlyErrorMessage } from "@/lib/errorMessages";

interface DialogRegisterProps {
  open: boolean;
  onClose: () => void;
  email?: string;
  onGoToLogin: () => void;
  isProcessing?: boolean;
}
const DialogRegister: React.FC<DialogRegisterProps> = ({
  open,
  onClose,
  email,
  onGoToLogin,
  isProcessing = false,
}) => {
  const [isResending, setIsResending] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setInterval(() => {
      setCooldown((prev) => (prev > 1 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  if (!open) return null;

  const handleProceed = () => {
    if (isProcessing) return;
    onClose();
    onGoToLogin();
  };

  const handleResend = async () => {
    if (!email || isResending || cooldown > 0) return;
    setIsResending(true);
    try {
      const res = await post<{ message: string }, { email: string }>(
        "/auth/resend-verification",
        { email }
      );
      setCooldown(60);
      toastSuccess(
        res?.message || "Tautan verifikasi baru telah dikirim ke email Anda."
      );
    } catch (error) {
      toastError(
        getFriendlyErrorMessage(error, {
          context: "auth-resend-verification",
          fallback: "Gagal mengirim ulang email verifikasi.",
        })
      );
    } finally {
      setIsResending(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4 py-6 sm:p-6">
      <div className="w-full max-w-sm sm:max-w-md rounded-xl bg-background text-foreground border border-border shadow-lg p-6 sm:p-8">
        <div className="text-center">
          <div className="mb-5 sm:mb-6 flex justify-center">
            <div className="relative">
              <div className="absolute inset-0 animate-ping rounded-full bg-emerald-400 opacity-75" />
              <div className="relative rounded-full bg-emerald-500/10 p-3 sm:p-4">
                <MailCheck className="h-12 w-12 sm:h-16 sm:w-16 text-emerald-500" />
              </div>
            </div>
          </div>
          <h3 className="mb-2 text-2xl sm:text-3xl font-semibold">
            Cek Email Anda!
          </h3>
          <p className="mb-4 text-sm sm:text-base text-muted-foreground">
            Akun Anda berhasil dibuat. Kami telah mengirimkan tautan verifikasi
            ke{" "}
            <span className="font-medium text-emerald-500 break-all">
              {email ?? "email Anda"}
            </span>
          </p>
          <div className="mb-5 sm:mb-6 rounded-lg bg-emerald-500/10 p-3 sm:p-4">
            <p className="text-sm sm:text-base text-emerald-600 dark:text-emerald-400">
              Buka email tersebut lalu klik tombol{" "}
              <span className="font-semibold">Verifikasi Email</span> sebelum
              masuk ke akun Anda. Jangan lupa cek folder Spam/Junk jika belum
              muncul.
            </p>
          </div>
          <div className="space-y-3 text-left">
            {[
              "Verifikasi email berlaku selama 24 jam",
              "Setelah terverifikasi, Anda bisa langsung masuk",
              "Mulai catat dan pantau keuangan Anda",
            ].map((txt) => (
              <div key={txt} className="flex items-center gap-3">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-500/10">
                  <CheckCircle className="h-4 w-4 text-emerald-500" />
                </div>
                <p className="text-sm sm:text-base text-foreground">{txt}</p>
              </div>
            ))}
          </div>
          <button
            onClick={handleProceed}
            type="button"
            disabled={isProcessing}
            className="mt-6 w-full rounded-lg bg-emerald-600 px-6 py-3 text-sm sm:text-base font-medium text-primary-foreground transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-70"
          >
            <span className="inline-flex items-center justify-center gap-2">
              {isProcessing && (
                <LoaderIcon className="h-4 w-4 animate-spin" />
              )}
              {isProcessing ? "Mengalihkan..." : "Ke Form Login"}
            </span>
          </button>
          {email && (
            <button
              onClick={handleResend}
              type="button"
              disabled={isResending || cooldown > 0}
              className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-lg border border-border px-4 py-2.5 text-sm font-medium text-foreground transition hover:bg-muted disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isResending ? (
                <>
                  <LoaderIcon className="h-4 w-4 animate-spin" />
                  Mengirim ulang...
                </>
              ) : cooldown > 0 ? (
                `Kirim ulang dalam ${cooldown} detik`
              ) : (
                <>
                  <Send className="h-4 w-4" />
                  Kirim Ulang Email Verifikasi
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default DialogRegister;
