"use client";
import { Calendar, Camera, Edit, LoaderIcon, Trash2 } from "lucide-react";
import type { AuthMeResponse } from "@/lib/types/auth";
import { useMemo, useRef } from "react";
import { UserAvatar } from "../ui/UserAvatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "../ui/dropdown-menu";

type Props = {
  userData: AuthMeResponse;
  isEditingProfile: boolean;
  onEdit: () => void;
  onUploadAvatar?: (file: File) => void;
  onDeleteAvatar?: () => void;
  isUploadingAvatar?: boolean;
  isDeletingAvatar?: boolean;
};

const ProfileHeaderCard: React.FC<Props> = ({
  userData,
  isEditingProfile,
  onEdit,
  onUploadAvatar,
  onDeleteAvatar,
  isUploadingAvatar = false,
  isDeletingAvatar = false,
}) => {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const displayName = useMemo(() => {
    const first = userData.userProfile.firstName || userData.data.name;
    const last = userData.userProfile.lastName;
    return last ? `${first} ${last}` : first;
  }, [
    userData.data.name,
    userData.userProfile.firstName,
    userData.userProfile.lastName,
  ]);
  const displayInitial = (displayName.charAt(0) || "?").toUpperCase();
  const hasAvatar = Boolean(userData.userProfile.avatarUrl?.trim());
  const isAvatarBusy = isUploadingAvatar || isDeletingAvatar;
  const canManageAvatar = Boolean(onUploadAvatar || onDeleteAvatar);

  const handlePick = () => {
    if (!onUploadAvatar || isAvatarBusy) return;
    inputRef.current?.click();
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!onUploadAvatar) return;
    const file = e.target.files?.[0];
    if (file) {
      onUploadAvatar(file);
      e.target.value = "";
    }
  };

  const handleDelete = () => {
    if (!onDeleteAvatar || !hasAvatar || isAvatarBusy) return;
    onDeleteAvatar();
  };

  const durationMember = userData.summary.durationMember;

  return (
    <div className="mb-6 overflow-hidden rounded-xl border border-border bg-card shadow-sm">
      <div className="h-32 bg-linear-to-br from-emerald-600 to-emerald-700"></div>
      <div className="px-4 pb-4 sm:px-6 sm:pb-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-end">
            <div className="relative -mt-16">
              {onUploadAvatar && (
                <input
                  ref={inputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleChange}
                />
              )}

              {canManageAvatar ? (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <button
                      type="button"
                      disabled={isAvatarBusy}
                      aria-label="Kelola foto profil"
                      className="group relative block cursor-pointer rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 focus-visible:ring-offset-card disabled:cursor-not-allowed disabled:opacity-75"
                    >
                      <UserAvatar
                        src={userData.userProfile.avatarUrl}
                        initial={displayInitial}
                        size={128}
                        priority
                        className="h-24 w-24 sm:h-32 sm:w-32 rounded-full border-4 border-card object-cover"
                        fallbackClassName="flex h-24 w-24 sm:h-32 sm:w-32 items-center justify-center rounded-full border-4 border-card bg-emerald-600 text-4xl text-white"
                      />
                      <span className="pointer-events-none absolute inset-1 flex items-center justify-center rounded-full bg-black/0 transition-colors group-hover:bg-black/25">
                        <Camera className="h-6 w-6 text-white opacity-0 transition-opacity group-hover:opacity-100" />
                      </span>
                      <span className="absolute bottom-0 right-0 flex items-center justify-center rounded-full border border-border bg-card p-2 shadow-lg transition group-hover:bg-gray-50 dark:group-hover:bg-zinc-800">
                        {isAvatarBusy ? (
                          <LoaderIcon className="h-5 w-5 animate-spin text-muted-foreground" />
                        ) : (
                          <Camera className="h-5 w-5 text-muted-foreground" />
                        )}
                      </span>
                    </button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent
                    align="start"
                    sideOffset={8}
                    className="w-44 bg-card text-foreground border border-border"
                  >
                    {onUploadAvatar && (
                      <DropdownMenuItem
                        onSelect={handlePick}
                        disabled={isAvatarBusy}
                        className="cursor-pointer flex items-center gap-2"
                      >
                        <Camera className="h-4 w-4 text-muted-foreground" />
                        <span>Ubah Foto</span>
                      </DropdownMenuItem>
                    )}
                    {onUploadAvatar && onDeleteAvatar && (
                      <DropdownMenuSeparator />
                    )}
                    {onDeleteAvatar && (
                      <DropdownMenuItem
                        onSelect={handleDelete}
                        disabled={!hasAvatar || isAvatarBusy}
                        className="cursor-pointer flex items-center gap-2 text-red-600 focus:text-red-600 dark:text-red-400 dark:focus:text-red-400"
                      >
                        <Trash2 className="h-4 w-4 text-red-500" />
                        <span>Hapus Foto</span>
                      </DropdownMenuItem>
                    )}
                  </DropdownMenuContent>
                </DropdownMenu>
              ) : (
                <UserAvatar
                  src={userData.userProfile.avatarUrl}
                  initial={displayInitial}
                  size={128}
                  priority
                  className="h-24 w-24 sm:h-32 sm:w-32 rounded-full border-4 border-card object-cover"
                  fallbackClassName="flex h-24 w-24 sm:h-32 sm:w-32 items-center justify-center rounded-full border-4 border-card bg-emerald-600 text-4xl text-white"
                />
              )}
            </div>
            <div className="pb-2">
              <h2 className="text-2xl text-foreground">{displayName}</h2>
              <p className="text-sm text-muted-foreground">
                {userData.data.email}
              </p>
              <div className="mt-2 flex items-center gap-2 text-sm text-muted-foreground">
                <Calendar className="h-4 w-4" />
                <span>Member selama {durationMember} bulan</span>
              </div>
            </div>
          </div>
          <div className="flex w-full sm:w-auto gap-2">
            {!isEditingProfile && (
              <button
                onClick={onEdit}
                className="flex w-full sm:w-auto items-center justify-center gap-2 rounded-lg border border-border px-4 py-2 text-foreground transition hover:bg-gray-50 dark:hover:bg-white/5"
              >
                <Edit className="h-4 w-4" />
                <span>Edit Profil</span>
              </button>
            )}
          </div>
        </div>
        <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-4 sm:grid-cols-4">
          <div className="rounded-lg bg-gray-50 dark:bg-white/5 p-3 sm:p-4 text-center">
            <p className="text-2xl text-emerald-600">
              {userData.summary.totalTransaction}
            </p>
            <p className="text-sm text-muted-foreground">Transaksi</p>
          </div>
          <div className="rounded-lg bg-gray-50 dark:bg-white/5 p-3 sm:p-4 text-center">
            <p className="text-2xl text-emerald-600">
              {userData.summary.totalAccount}
            </p>
            <p className="text-sm text-muted-foreground">Rekening</p>
          </div>
          <div className="rounded-lg bg-gray-50 dark:bg-white/5 p-3 sm:p-4 text-center">
            <p className="text-2xl text-emerald-600">
              {userData.summary.totalGroup}
            </p>
            <p className="text-sm text-muted-foreground">Grup</p>
          </div>
          <div className="rounded-lg bg-gray-50 dark:bg-white/5 p-3 sm:p-4 text-center">
            <p className="text-2xl text-emerald-600">
              {durationMember} bulan
            </p>
            <p className="text-sm text-muted-foreground">Member</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProfileHeaderCard;
