import GroupPage from "@/components/groups/GroupPage";
import { GroupListSkeleton } from "@/components/groups/GroupSkeleton";
import { serverGet } from "@/lib/api/server";
import { AuthMeResponse } from "@/lib/types/auth";
import { GroupListResponse } from "@/lib/types/group";
import type { Metadata } from "next";
import React, { Suspense } from "react";

export const metadata: Metadata = {
  title: "Grup",
};

const getGroups = async () => {
  const user = await serverGet<AuthMeResponse>("/auth/me");
  const res = await serverGet<GroupListResponse>(
    `/groups/user/${user.data.id}`
  );
  return res;
};

const page = async () => {
  const { data: groups, summary } = await getGroups();
  return (
    <Suspense fallback={<GroupListSkeleton />}>
      <GroupPage data={groups} summary={summary} />
    </Suspense>
  );
};

export default page;
