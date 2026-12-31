"use client";
import Link from "next/link";
import { LogOut, Pencil, User2 } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { AuthMeResponse } from "@/lib/types/auth";
import { Spinner } from "@/components/ui/spinner";
import { UserAvatar } from "@/components/ui/UserAvatar";

type Variant = "full" | "icon";
interface ProfileDropdownProps {
  user: AuthMeResponse;
  onLogout?: () => void;
  align?: "start" | "end";
  variant?: Variant;
  isLoggingOut?: boolean;
}
export function ProfileDropdown({
  user,
  onLogout,
  align = "start",
  variant = "full",
  isLoggingOut = false,
}: ProfileDropdownProps) {
  const nameBase = user.userProfile.firstName || user.data.name;
  const displayName = user.userProfile.lastName
    ? `${nameBase} ${user.userProfile.lastName}`
    : nameBase;
  const initial = (displayName.charAt(0) || "?").toUpperCase();
  const isLogoutDisabled = !onLogout || isLoggingOut;
  const Trigger = (
    <>
      <UserAvatar
        src={user.userProfile?.avatarUrl}
        initial={initial}
        size={40}
        sizes="40px"
        className={
          variant === "icon"
            ? "h-9 w-9 sm:h-10 sm:w-10 rounded-full object-cover"
            : "h-10 w-10 rounded-full object-cover"
        }
        fallbackClassName={
          variant === "icon"
            ? "flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-full bg-emerald-600 text-white"
            : "flex h-10 w-10 items-center justify-center rounded-full bg-emerald-600 text-white"
        }
      />
      {variant === "full" && (
        <div className="min-w-0 flex-1 text-left">
          <p className="truncate text-sm text-foreground">{displayName}</p>
          <p className="truncate text-xs text-muted-foreground">
            {user.data.email}
          </p>
        </div>
      )}
    </>
  );
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        {variant === "icon" ? (
          <button
            className="inline-flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-full border border-border bg-card overflow-hidden disabled:cursor-not-allowed disabled:opacity-60"
            data-guide-target="profile-menu"
            aria-label="Menu akun"
            disabled={isLoggingOut}
            aria-busy={isLoggingOut}
          >
            {Trigger}
          </button>
        ) : (
          <button
            className="flex w-full items-center gap-3 rounded-lg border border-border bg-gray-50 dark:bg-white/5 p-3 transition hover:bg-gray-100 dark:hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-60"
            data-guide-target="profile-menu"
            aria-label="Menu akun"
            disabled={isLoggingOut}
            aria-busy={isLoggingOut}
          >
            {Trigger}
          </button>
        )}
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align={align}
        className="w-52 bg-card text-foreground border border-border"
      >
        <DropdownMenuLabel className="min-w-0">
          <div className="truncate">{displayName}</div>
          <div className="truncate text-xs font-normal text-muted-foreground">
            {user.data.email}
          </div>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild disabled={isLoggingOut}>
          <Link
            href="/dashboard/profile"
            data-guide-target="profile-link"
            className="flex items-center gap-2"
          >
            <User2 className="h-4 w-4" />
            <span>Profile</span>
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild disabled={isLoggingOut}>
          <Link
            href="/dashboard/profile?edit=true"
            className="flex items-center gap-2"
          >
            <Pencil className="h-4 w-4" />
            <span>Edit Profil</span>
          </Link>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          className="cursor-pointer text-red-600 focus:text-red-600 flex items-center gap-2"
          onClick={() => {
            if (isLogoutDisabled) return;
            onLogout?.();
          }}
          disabled={isLogoutDisabled}
        >
          {isLoggingOut ? (
            <>
              <Spinner className="text-red-500" />
              <span>Keluar...</span>
            </>
          ) : (
            <>
              <LogOut className="h-4 w-4 text-red-500" />
              <span>Keluar</span>
            </>
          )}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
