"use client";
import { useEffect, useState, type ReactNode, useCallback } from "react";
import { usePathname } from "next/navigation";
import { Navbar } from "@/components/layout/dashboard/Navbar";
import { Sidebar } from "@/components/layout/dashboard/Sidebar";
import { BottomTabs } from "@/components/layout/dashboard/mobile/BottomTabs";
import { get, post } from "@/lib/axios";
import { useLoadingStore } from "@/store/useLoadingStore";
import { UserProvider } from "@/components/providers/UserProvider";
import { FloatingButton } from "@/components/layout/dashboard/mobile/FloatingButton";
import { AuthMeResponse } from "@/lib/types/auth";
import { useNotificationPolling } from "@/hooks/useNotificationPolling";
import { useNotificationStore } from "@/store/useNotificationStore";
import { useBuddyStore } from "@/store/useBuddyStore";
import { useAssistantStore } from "@/store/useAssistantStore";
import { NataFloatingWidget } from "@/components/assistant/NataFloatingWidget";
import { NataGuideOverlay } from "@/components/assistant/NataGuideOverlay";

export function DashboardClient({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const isAssistantPage = Boolean(pathname?.startsWith("/dashboard/assistant"));
  const { startLoading, stopLoading } = useLoadingStore();
  const [user, setUser] = useState<AuthMeResponse | null>(null);
  const [isUserLoading, setIsUserLoading] = useState(true);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  useNotificationPolling(Boolean(user?.data?.id) && !isLoggingOut);

  const redirectToLogin = useCallback((preserveRedirect = false) => {
    setUser(null);
    useNotificationStore.getState().reset();
    useAssistantStore.getState().clearMessages();
    if (
      preserveRedirect &&
      typeof window !== "undefined" &&
      window.location.pathname.startsWith("/dashboard")
    ) {
      const target = encodeURIComponent(
        `${window.location.pathname}${window.location.search}`
      );
      window.location.replace(`/auth?sign=login&redirect=${target}`);
      return;
    }
    window.location.replace("/auth?sign=login");
  }, []);

  useEffect(() => {
    let cancelled = false;
    const fetchUserData = async () => {
      setIsUserLoading(true);
      try {
        const response = await get<AuthMeResponse>("/auth/me");
        if (!cancelled && response?.data?.id) {
          setUser(response);
          useBuddyStore
            .getState()
            .hydrateFromRaw(response.userProfile?.buddyConfig);
        }
      } catch (err) {
        console.error("Gagal memuat user saat init dashboard:", err);
        if (!cancelled) redirectToLogin(true);
      } finally {
        if (!cancelled) setIsUserLoading(false);
      }
    };
    void fetchUserData();
    return () => {
      cancelled = true;
    };
  }, [redirectToLogin]);

  const handleLogout = useCallback(async () => {
    if (isLoggingOut) return;
    setIsLoggingOut(true);
    startLoading();
    try {
      await post<{ ok: boolean }>("/auth/logout");
      redirectToLogin();
    } catch (err) {
      console.error("Gagal logout:", err);
      stopLoading();
      setIsLoggingOut(false);
    }
  }, [isLoggingOut, startLoading, stopLoading, redirectToLogin]);

  return (
    <UserProvider value={{ user, isLoading: isUserLoading, setUser }}>
      <div className="flex h-dvh overflow-hidden bg-background text-foreground">
        <Sidebar
          userData={user}
          onLogout={handleLogout}
          isLoading={isUserLoading}
          isLoggingOut={isLoggingOut}
        />

        <main className="flex flex-1 flex-col overflow-hidden">
          <Navbar
            userData={user}
            isLoading={isUserLoading}
            onLogout={handleLogout}
            isLoggingOut={isLoggingOut}
          />

          <div
            className={
              isAssistantPage
                ? "flex min-h-0 flex-1 flex-col overflow-hidden p-4 sm:p-6 pb-[calc(5.75rem+env(safe-area-inset-bottom))] lg:pb-6"
                : "flex-1 overflow-y-auto p-4 sm:p-6 pb-[calc(9.5rem+env(safe-area-inset-bottom))] lg:pb-6"
            }
          >
            {children}
          </div>
          <FloatingButton />
          <NataFloatingWidget />
          <NataGuideOverlay />
          <BottomTabs />
        </main>
      </div>
    </UserProvider>
  );
}
