"use client";
import React, { useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import ProfileHeaderCard from "@/components/profile/ProfileHeaderCard";
import ProfileTabs from "@/components/profile/ProfileTabs";
import ProfileInfoTab from "@/components/profile/ProfileInfoTab";
import ProfileSecurityTab from "@/components/profile/ProfileSecurityTab";
import ProfilePreferencesTab from "@/components/profile/ProfilePreferencesTab";
import ProfileBuddyTab from "@/components/profile/ProfileBuddyTab";
import ChangePasswordModal from "@/components/profile/ChangePasswordModal";
import { useUser } from "../providers/UserProvider";
import { api, del, put } from "@/lib/axios";
import { toastError, toastSuccess } from "@/lib/toast";
import { getFriendlyErrorMessage } from "@/lib/errorMessages";
import ProfileSkeleton from "./ProfileSkeleton";
import { useTheme } from "next-themes";
import { AuthMeResponse } from "@/lib/types/auth";
import { Preferences, Profile, ProfileUpdatePayload } from "@/lib/types/profile";
import {
  usePreferencesStore,
  type NotificationPreferenceKey,
} from "@/store/usePreferencesStore";
import { useToggleStore } from "@/store/useToggleStore";

export type ActiveTab = "profile" | "security" | "preferences" | "buddy";
const ProfilePage = () => {
  const { user, setUser, isLoading: isUserLoading } = useUser();
  const searchParams = useSearchParams();
  const [saving, setSaving] = useState(false);
  const [savingPeriod, setSavingPeriod] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [deletingAvatar, setDeletingAvatar] = useState(false);
  const [activeTab, setActiveTab] = useState<ActiveTab>("profile");
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [showChangePassword, setShowChangePassword] = useState(false);
  const { theme, setTheme } = useTheme();
  const currency = usePreferencesStore((state) => state.currency);
  const language = usePreferencesStore((state) => state.language);
  const notifications = usePreferencesStore((state) => state.notifications);
  const profilePublic = usePreferencesStore((state) => state.profilePublic);
  const setCurrency = usePreferencesStore((state) => state.setCurrency);
  const setLanguage = usePreferencesStore((state) => state.setLanguage);
  const setNotification = usePreferencesStore((state) => state.setNotification);
  const setProfilePublic = usePreferencesStore(
    (state) => state.setProfilePublic
  );
  const showBalance = useToggleStore(
    (state) => state.toggles.balanceVisibility
  );
  const setToggle = useToggleStore((state) => state.setToggle);
  const [prevUser, setPrevUser] = useState(user);
  const [profileFormData, setProfileFormData] = useState<ProfileUpdatePayload>(
    () =>
      user
        ? {
            first_name: user.userProfile.firstName || user.data.name || "",
            last_name: user.userProfile.lastName || "",
            phone: user.userProfile.phone || "",
            address: user.userProfile.address || "",
            bio: user.userProfile.bio || "",
            birthdate: "",
          }
        : {
            first_name: "",
            last_name: "",
            phone: "",
            address: "",
            bio: "",
          }
  );
  const mapProfileToUserProfile = (
    profile: Profile | null | undefined,
    fallbackName: string,
    fallbackPeriodStartDay?: number
  ): AuthMeResponse["userProfile"] => ({
    firstName: profile?.first_name || fallbackName || "",
    lastName: profile?.last_name ?? "",
    phone: profile?.phone ?? "",
    address: profile?.address ?? "",
    bio: profile?.bio ?? "",
    avatarUrl: profile?.avatar_url ?? "",
    periodStartDay: profile?.period_start_day ?? fallbackPeriodStartDay ?? 1,
    buddyConfig: profile?.buddy_config ?? "",
  });
  if (prevUser !== user) {
    setPrevUser(user);
    if (!user) {
      setProfileFormData({
        first_name: "",
        last_name: "",
        phone: "",
        address: "",
        bio: "",
      });
    } else {
      setProfileFormData({
        first_name: user.userProfile.firstName || user.data.name || "",
        last_name: user.userProfile.lastName || "",
        phone: user.userProfile.phone || "",
        address: user.userProfile.address || "",
        bio: user.userProfile.bio || "",
        birthdate: "",
      });
    }
  }

  const preferences = useMemo<Preferences>(
    () => ({
      currency,
      language,
      theme: (theme as Preferences["theme"]) || "system",
      notifications,
      privacy: {
        showBalance,
        profilePublic,
      },
    }),
    [currency, language, theme, notifications, showBalance, profilePublic]
  );

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profileFormData) return;
    try {
      setErrorMsg(null);
      setSaving(true);
      const payload: ProfileUpdatePayload = { ...profileFormData };
      if (!payload.birthdate) {
        delete payload.birthdate;
      } else {
        const parsed = new Date(payload.birthdate);
        if (Number.isNaN(parsed.getTime())) {
          delete payload.birthdate;
        } else {
          payload.birthdate = parsed.toISOString();
        }
      }
      const updatedProfile = await put<{ data: Profile }>(
        "/profile",
        payload
      );
      setUser((prev) =>
        prev
          ? {
              ...prev,
              userProfile: mapProfileToUserProfile(
                updatedProfile.data,
                prev.data.name
              ),
            }
          : prev
      );
      setIsEditingProfile(false);
      toastSuccess("Profil berhasil diperbarui");
    } catch (error) {
      const message = getFriendlyErrorMessage(error, {
        context: "profile",
        fallback:
          "Gagal menyimpan perubahan profil. Periksa kembali data Anda dan coba lagi.",
      });
      toastError(message);
      setErrorMsg(message);
    } finally {
      setSaving(false);
    }
  };

  const handleCancelEdit = () => {
    if (user) {
      setProfileFormData({
        first_name: user.userProfile.firstName || user.data.name || "",
        last_name: user.userProfile.lastName || "",
        phone: user.userProfile.phone || "",
        address: user.userProfile.address || "",
        bio: user.userProfile.bio || "",
        birthdate: "",
      });
    }
    setIsEditingProfile(false);
  };

  const handleUploadAvatar = async (file: File) => {
    setErrorMsg(null);
    setUploadingAvatar(true);
    try {
      const formData = new FormData();
      formData.append("avatar", file);
      const res = await api.post<{ data: Profile }>(
        "/profile/avatar",
        formData,
        {
          headers: { "Content-Type": "multipart/form-data" },
        }
      );
      setUser((prev) =>
        prev
          ? {
              ...prev,
              userProfile: mapProfileToUserProfile(
                res.data.data,
                prev.data.name
              ),
            }
          : prev
      );
      toastSuccess("Avatar berhasil diunggah");
    } catch (error) {
      const message = getFriendlyErrorMessage(error, {
        context: "avatar",
        fallback: "Gagal mengunggah foto profil. Silakan coba lagi.",
      });
      setErrorMsg(message);
      toastError(message);
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleDeleteAvatar = async () => {
    setErrorMsg(null);
    setDeletingAvatar(true);
    try {
      const res = await del<{ data: Profile }>("/profile/avatar");
      setUser((prev) =>
        prev
          ? {
              ...prev,
              userProfile: mapProfileToUserProfile(
                res.data,
                prev.data.name
              ),
            }
          : prev
      );
      toastSuccess("Foto profil berhasil dihapus");
    } catch (error) {
      const message = getFriendlyErrorMessage(error, {
        context: "avatar",
        fallback: "Gagal menghapus foto profil. Silakan coba lagi.",
      });
      setErrorMsg(message);
      toastError(message);
    } finally {
      setDeletingAvatar(false);
    }
  };

  const handlePeriodStartDayChange = async (nextDay: number) => {
    if (savingPeriod) return;
    try {
      setSavingPeriod(true);
      const updatedProfile = await put<{ data: Profile }>("/profile", {
        period_start_day: nextDay,
      });
      setUser((prev) =>
        prev
          ? {
              ...prev,
              userProfile: mapProfileToUserProfile(
                updatedProfile.data,
                prev.data.name,
                nextDay
              ),
            }
          : prev
      );
      toastSuccess(`Periode bulanan pribadi diubah ke mulai tanggal ${nextDay}`);
    } catch (error) {
      toastError(
        getFriendlyErrorMessage(error, {
          context: "profile",
          fallback: "Gagal menyimpan periode bulanan. Silakan coba lagi.",
        })
      );
    } finally {
      setSavingPeriod(false);
    }
  };

  const handlePreferenceChange = (
    category: keyof Preferences,
    key: string,
    value: unknown
  ) => {
    if (category === "currency" && typeof value === "string") {
      setCurrency(value);
      return;
    }
    if (category === "language" && typeof value === "string") {
      setLanguage(value);
      return;
    }
    if (category === "theme" && typeof value === "string") {
      setTheme(value);
      return;
    }
    if (category === "notifications") {
      setNotification(key as NotificationPreferenceKey, Boolean(value));
      return;
    }
    if (category === "privacy") {
      if (key === "showBalance") {
        setToggle("balanceVisibility", Boolean(value));
      } else if (key === "profilePublic") {
        setProfilePublic(Boolean(value));
      }
    }
  };

  const searchParamsKey = `${searchParams.get("edit") ?? ""}:${searchParams.get("tab") ?? ""}`;
  const [prevSearchParamsKey, setPrevSearchParamsKey] = useState<string | null>(
    null
  );
  if (prevSearchParamsKey !== searchParamsKey) {
    setPrevSearchParamsKey(searchParamsKey);
    if (searchParams.get("edit") === "true") {
      setActiveTab("profile");
      setIsEditingProfile(true);
    } else if (searchParams.get("tab") === "buddy") {
      setActiveTab("buddy");
    }
  }

  const isPageLoading = isUserLoading;
  return (
    <>
      {isPageLoading && <ProfileSkeleton />}
      {!isPageLoading && user && (
        <>
          <ProfileHeaderCard
            userData={user}
            isEditingProfile={isEditingProfile}
            onEdit={() => setIsEditingProfile(true)}
            onUploadAvatar={handleUploadAvatar}
            onDeleteAvatar={handleDeleteAvatar}
            isUploadingAvatar={uploadingAvatar}
            isDeletingAvatar={deletingAvatar}
          />

          <ProfileTabs activeTab={activeTab} onChangeTab={setActiveTab} />
          {errorMsg && <p className="mb-3 text-sm text-red-600">{errorMsg}</p>}

          {activeTab === "profile" && (
            <ProfileInfoTab
              isEditing={isEditingProfile}
              userData={user}
              profileFormData={profileFormData}
              setProfileFormData={setProfileFormData}
              onSave={handleSaveProfile}
              onCancel={handleCancelEdit}
              isSaving={saving}
            />
          )}

          {activeTab === "security" && (
            <ProfileSecurityTab
              onOpenChangePassword={() => setShowChangePassword(true)}
            />
          )}

          {activeTab === "preferences" && (
            <ProfilePreferencesTab
              preferences={preferences}
              periodStartDay={user.userProfile.periodStartDay ?? 1}
              isSavingPeriod={savingPeriod}
              onPeriodStartDayChange={(day) =>
                void handlePeriodStartDayChange(day)
              }
              onPreferenceChange={handlePreferenceChange}
            />
          )}

          {activeTab === "buddy" && <ProfileBuddyTab />}

          <ChangePasswordModal
            open={showChangePassword}
            onClose={() => setShowChangePassword(false)}
          />
        </>
      )}
    </>
  );
};

export default ProfilePage;
