"use client";
import { put } from "@/lib/axios";
import { toastError, toastSuccess } from "@/lib/toast";
import { getFriendlyErrorMessage } from "@/lib/errorMessages";
import { PasswordChangePayload } from "@/lib/types/profile";
import { Eye, EyeOff, LoaderIcon, X } from "lucide-react";
import React, { useState } from "react";

type Props = {
  open: boolean;
  onClose: () => void;
};

const ChangePasswordModal: React.FC<Props> = ({ open, onClose }) => {
  const [passwordFormData, setPasswordFormData] =
    useState<PasswordChangePayload>({
      old_password: "",
      new_password: "",
      confirm_password: "",
    });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  if (!open) return null;
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setIsSubmitting(true);
    try {
      const res = await put<{ message: string; reauth_required?: boolean }>(
        "/users/password",
        passwordFormData
      );
      toastSuccess(
        res?.reauth_required
          ? "Password berhasil diubah. Silakan masuk kembali."
          : "Password berhasil diubah"
      );
      if (res?.reauth_required && typeof window !== "undefined") {
        setTimeout(() => {
          window.location.href = new URL(
            "/auth?sign=login",
            window.location.origin
          ).toString();
        }, 1200);
      }
    } catch (error) {
      toastError(
        getFriendlyErrorMessage(error, {
          context: "password-change",
          fallback:
            "Gagal mengubah password. Periksa kembali input Anda dan coba lagi.",
        })
      );
      return;
    } finally {
      setIsSubmitting(false);
    }
    setPasswordFormData({
      old_password: "",
      new_password: "",
      confirm_password: "",
    });
    onClose();
  };
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3 sm:p-4 py-6">
      <div className="w-full max-w-md rounded-xl bg-card p-4 sm:p-6 max-h-[85vh] overflow-auto border border-border">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-xl text-foreground">Ubah Password</h3>
          <button
            onClick={onClose}
            disabled={isSubmitting}
            className="rounded-lg p-2 transition hover:bg-gray-100 dark:hover:bg-white/5 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <X className="h-5 w-5 text-muted-foreground" />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="oldpassword"
              className="mb-2 block text-sm text-muted-foreground"
            >
              Password Saat Ini
            </label>
            <div className="relative">
              <input
                id="oldpassword"
                type={showCurrentPassword ? "text" : "password"}
                value={passwordFormData.old_password}
                onChange={(e) =>
                  setPasswordFormData((prev) => ({
                    ...prev,
                    old_password: e.target.value,
                  }))
                }
                className="w-full rounded-lg border border-gray-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-4 py-2 pr-12 text-foreground focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
                disabled={isSubmitting}
                required
              />
              <button
                type="button"
                onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                disabled={isSubmitting}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                {showCurrentPassword ? (
                  <EyeOff className="h-5 w-5" />
                ) : (
                  <Eye className="h-5 w-5" />
                )}
              </button>
            </div>
          </div>

          <div>
            <label
              htmlFor="newpassword"
              className="mb-2 block text-sm text-muted-foreground"
            >
              Password Baru
            </label>
            <div className="relative">
              <input
                id="newpassword"
                type={showNewPassword ? "text" : "password"}
                value={passwordFormData.new_password}
                onChange={(e) =>
                  setPasswordFormData((prev) => ({
                    ...prev,
                    new_password: e.target.value,
                  }))
                }
                className="w-full rounded-lg border border-gray-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-4 py-2 pr-12 text-foreground focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
                disabled={isSubmitting}
                required
              />
              <button
                type="button"
                onClick={() => setShowNewPassword(!showNewPassword)}
                disabled={isSubmitting}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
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
              htmlFor="confirmpassword"
              className="mb-2 block text-sm text-muted-foreground"
            >
              Konfirmasi Password Baru
            </label>
            <div className="relative">
              <input
                id="confirmpassword"
                type={showConfirmPassword ? "text" : "password"}
                value={passwordFormData.confirm_password}
                onChange={(e) =>
                  setPasswordFormData((prev) => ({
                    ...prev,
                    confirm_password: e.target.value,
                  }))
                }
                className="w-full rounded-lg border border-gray-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-4 py-2 pr-12 text-foreground focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
                disabled={isSubmitting}
                required
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                disabled={isSubmitting}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                {showConfirmPassword ? (
                  <EyeOff className="h-5 w-5" />
                ) : (
                  <Eye className="h-5 w-5" />
                )}
              </button>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2 sm:gap-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="flex w-full items-center justify-center rounded-lg border border-border px-3 py-2 text-sm font-medium text-foreground transition hover:bg-gray-50 dark:hover:bg-white/5 disabled:cursor-not-allowed disabled:opacity-60 sm:px-4"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex w-full items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-emerald-600 px-3 py-2 text-sm font-medium text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60 sm:px-4"
            >
              {isSubmitting && <LoaderIcon className="h-4 w-4 animate-spin" />}
              <span>Ubah Password</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ChangePasswordModal;
