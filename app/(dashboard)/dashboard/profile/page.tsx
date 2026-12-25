import ProfilePage from "@/components/profile/ProfilePage";
import ProfileSkeleton from "@/components/profile/ProfileSkeleton";
import type { Metadata } from "next";
import React, { Suspense } from "react";

export const metadata: Metadata = {
  title: "Profil Saya",
};

const page = async () => {
  return (
    <Suspense fallback={<ProfileSkeleton />}>
      <ProfilePage />
    </Suspense>
  );
};

export default page;
