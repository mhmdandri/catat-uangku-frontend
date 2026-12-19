"use client";
import React, { useCallback, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import axios from "axios";
import { BProgress } from "@bprogress/core";
import { LoaderIcon, MailWarning, Send } from "lucide-react";
import { post } from "@/lib/axios";
import DialogRegister from "../DialogRegister";
import DialogForgetPwd from "../DialogForgetPwd";
import AuthForm from "./AuthForm";
import AuthToggle from "./AuthToggle";
import BackLink from "./BackLink";
import BrandHeader from "./BrandHeader";
import IllustrationPanel from "./IllustrationPanel";
import IntroText from "./IntroText";
import SectionDivider from "./SectionDivider";
import SocialLoginButtons from "./SocialLoginButtons";
import TurnstileWidget, {
  TURNSTILE_SITE_KEY,
  type TurnstileWidgetHandle,
} from "./TurnstileWidget";
import { toastError, toastSuccess } from "@/lib/toast";
import {
  getFriendlyErrorMessage,
  getFriendlyOAuthErrorMessage,
} from "@/lib/errorMessages";
import { LoginPayload, RegisterPayload } from "@/lib/types/auth";

const getSafeRedirectTarget = (rawRedirect: string | null): string => {
  if (!rawRedirect || !rawRedirect.startsWith("/")) return "/dashboard";
  try {
    const resolved = new URL(rawRedirect, window.location.origin);
    if (resolved.origin !== window.location.origin) return "/dashboard";
    if (
      resolved.pathname !== "/dashboard" &&
      !resolved.pathname.startsWith("/dashboard/")
    ) {
      return "/dashboard";
    }
    return `${resolved.pathname}${resolved.search}${resolved.hash}`;
  } catch {
    return "/dashboard";
  }
};

const Login = () => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const signParam = searchParams.get("sign");
  const oauthError = searchParams.get("error");
  const [isLogin, setIsLogin] = useState(signParam !== "register");

  useEffect(() => {
    if (!oauthError) return;
    toastError(getFriendlyOAuthErrorMessage(oauthError));
    const params = new URLSearchParams(searchParams.toString());
    params.delete("error");
    const qs = params.toString();
    router.replace(qs ? `/auth?${qs}` : "/auth", { scroll: false });
  }, [oauthError, searchParams, router]);
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isRedirecting, setIsRedirecting] = useState(false);
  const submittingRef = useRef(false);
  const formRef = useRef<HTMLFormElement>(null);
  const isBusy = isSubmitting || isRedirecting;
  const [open, setOpen] = useState(false);
  const [registeredEmail, setRegisteredEmail] = useState("");
  const [showForgetPassword, setShowForgetPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [unverifiedEmail, setUnverifiedEmail] = useState("");
  const [isResendingVerification, setIsResendingVerification] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [remember, setRemember] = useState(false);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setInterval(() => {
      setResendCooldown((prev) => (prev > 1 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [resendCooldown]);
  const [turnstileToken, setTurnstileToken] = useState("");
  const turnstileRef = useRef<TurnstileWidgetHandle>(null);
  const [formData, setFormData] = useState<RegisterPayload>({
    email: "",
    password: "",
    name: "",
    confirmPassword: "",
  });

  useEffect(() => {
    if (showForgetPassword || open || isBusy) return;

    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      if (
        e.key !== "Enter" ||
        e.repeat ||
        e.defaultPrevented ||
        e.isComposing ||
        e.ctrlKey ||
        e.metaKey ||
        e.altKey ||
        e.shiftKey
      ) {
        return;
      }

      const target = e.target instanceof Element ? e.target : null;
      if (target && formRef.current?.contains(target)) {
        return;
      }
      if (
        target?.closest(
          "a, button, input, select, textarea, [role='button'], [contenteditable='true']"
        )
      ) {
        return;
      }

      const form = formRef.current;
      if (!form) return;

      e.preventDefault();
      if (typeof form.requestSubmit === "function") {
        form.requestSubmit();
      } else {
        form.dispatchEvent(
          new Event("submit", { bubbles: true, cancelable: true })
        );
      }
    };

    window.addEventListener("keydown", handleGlobalKeyDown);
    return () => window.removeEventListener("keydown", handleGlobalKeyDown);
  }, [showForgetPassword, open, isBusy]);

  const setMode = useCallback(
    (mode: "login" | "register") => {
      setIsLogin(mode === "login");
      setTurnstileToken("");
      setErrorMessage("");
      setUnverifiedEmail("");
      const params = new URLSearchParams(searchParams.toString());
      params.set("sign", mode);
      router.replace(`/auth?${params.toString()}`, { scroll: false });
    },
    [searchParams, router]
  );

  const handleResendVerification = async () => {
    if (!unverifiedEmail || isResendingVerification || resendCooldown > 0) return;
    setIsResendingVerification(true);
    try {
      const res = await post<{ message: string }, { email: string }>(
        "/auth/resend-verification",
        { email: unverifiedEmail }
      );
      setResendCooldown(60);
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
      setIsResendingVerification(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submittingRef.current || isBusy) return;
    setErrorMessage("");
    setUnverifiedEmail("");
    if (!isLogin) {
      if (formData.password !== formData.confirmPassword) {
        setErrorMessage("Password dan konfirmasi password tidak sesuai");
        return;
      }
      if (formData.password.length < 6) {
        setErrorMessage("Password minimal 6 karakter");
        return;
      }
    }
    if (TURNSTILE_SITE_KEY && !turnstileToken) {
      toastError("Selesaikan verifikasi keamanan terlebih dahulu");
      return;
    }

    submittingRef.current = true;
    setIsSubmitting(true);
    BProgress.start();
    try {
      if (isLogin) {
        const payload: LoginPayload = {
          email: formData.email,
          password: formData.password,
          remember_me: remember,
          turnstile_token: turnstileToken,
        };
        // Token Turnstile hanya berlaku sekali; reset widget setiap submit.
        turnstileRef.current?.reset();
        await post<{ ok: boolean }, LoginPayload>("/auth/login", payload);
        setIsSubmitting(false);
        setIsRedirecting(true);
        window.location.replace(
          getSafeRedirectTarget(searchParams.get("redirect"))
        );
        return;
      }
      const payload: RegisterPayload = {
        ...formData,
        turnstile_token: turnstileToken,
      };
      // Token Turnstile hanya berlaku sekali; reset widget setiap submit.
      turnstileRef.current?.reset();
      await post("/auth/register", payload);
      setRegisteredEmail(payload.email);
      setMode("login");
      setOpen(true);
      BProgress.done();
      submittingRef.current = false;
      setIsSubmitting(false);
    } catch (err) {
      BProgress.done();
      submittingRef.current = false;
      setIsSubmitting(false);
      if (isLogin && axios.isAxiosError(err)) {
        const errData = err.response?.data as
          | { code?: string; error?: string }
          | undefined;
        if (
          err.response?.status === 403 &&
          (errData?.code === "EMAIL_NOT_VERIFIED" ||
            errData?.error?.toLowerCase().includes("belum diverifikasi"))
        ) {
          setUnverifiedEmail(formData.email.trim());
        }
      }
      toastError(
        getFriendlyErrorMessage(err, {
          context: isLogin ? "auth-login" : "auth-register",
          fallback: isLogin
            ? "Gagal masuk. Periksa kembali email dan password Anda."
            : "Pendaftaran gagal. Silakan coba lagi.",
        })
      );
    }
  };
  return (
    <>
      <DialogForgetPwd
        open={showForgetPassword}
        onClose={() => setShowForgetPassword(false)}
      />
      <DialogRegister
        open={open}
        email={registeredEmail}
        onClose={() => setOpen(false)}
        onGoToLogin={() => setMode("login")}
        isProcessing={isSubmitting}
      />
      <div className="min-h-dvh bg-white dark:bg-zinc-950 transition-colors">
        <div className="flex min-h-dvh w-full">
          <div className="flex w-full flex-col justify-center px-4 sm:px-6 py-10 sm:py-6 lg:w-1/2 lg:px-16">
            <div className="mx-auto w-full max-w-md">
              <BackLink />
              <BrandHeader />
              <IntroText isLogin={isLogin} />
              {isLogin && unverifiedEmail && (
                <div className="mb-4 rounded-lg border border-amber-300 dark:border-amber-700/60 bg-amber-50 dark:bg-amber-950/40 p-3.5 text-sm">
                  <div className="flex items-start gap-2.5">
                    <MailWarning className="mt-0.5 h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" />
                    <div className="flex-1">
                      <p className="font-medium text-amber-900 dark:text-amber-200">
                        Email belum diverifikasi
                      </p>
                      <p className="mt-0.5 text-xs text-amber-800 dark:text-amber-300/90">
                        Silakan cek kotak masuk atau folder spam pada{" "}
                        <span className="font-medium break-all">
                          {unverifiedEmail}
                        </span>
                        .
                      </p>
                      <button
                        type="button"
                        onClick={handleResendVerification}
                        disabled={
                          isResendingVerification || resendCooldown > 0
                        }
                        className="mt-2.5 inline-flex items-center gap-1.5 rounded-md bg-amber-600 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-amber-700 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {isResendingVerification ? (
                          <>
                            <LoaderIcon className="h-3.5 w-3.5 animate-spin" />
                            Mengirim...
                          </>
                        ) : resendCooldown > 0 ? (
                          `Kirim ulang dalam ${resendCooldown} detik`
                        ) : (
                          <>
                            <Send className="h-3.5 w-3.5" />
                            Kirim Ulang Email Verifikasi
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              )}
              <AuthForm
                formRef={formRef}
                isLogin={isLogin}
                formData={formData}
                setFormData={setFormData}
                showPassword={showPassword}
                setShowPassword={setShowPassword}
                isLoading={isBusy}
                onSubmit={handleSubmit}
                onForgotPassword={() => setShowForgetPassword(true)}
                errorMessage={errorMessage}
                remember={remember}
                setRemember={setRemember}
                submitDisabled={
                  Boolean(TURNSTILE_SITE_KEY) && !turnstileToken
                }
                beforeSubmit={
                  <TurnstileWidget
                    key={isLogin ? "login" : "signup"}
                    ref={turnstileRef}
                    action={isLogin ? "login" : "signup"}
                    onToken={setTurnstileToken}
                  />
                }
              />
              <SectionDivider />
              <SocialLoginButtons remember={remember} disabled={isBusy} />
              <AuthToggle
                isLogin={isLogin}
                onToggle={() => setMode(isLogin ? "register" : "login")}
              />
            </div>
          </div>
          <IllustrationPanel />
        </div>
      </div>
    </>
  );
};

export default Login;
