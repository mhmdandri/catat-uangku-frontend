import ProfilePage from "@/components/profile/ProfilePage";
import ProfileSkeleton from "@/components/profile/ProfileSkeleton";
import React, { Suspense } from "react";

const page = async () => {
  return (
    <Suspense fallback={<ProfileSkeleton />}>
      <ProfilePage />
    </Suspense>
  );
};

export default page;
