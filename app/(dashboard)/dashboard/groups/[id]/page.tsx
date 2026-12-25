import GroupDetailView from "@/components/groups/GroupDetailView";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Detail Grup",
};

type PageProps = {
  params: Promise<{ id: string }>;
};

const page = async ({ params }: PageProps) => {
  const { id } = await params;
  return <GroupDetailView groupId={id} />;
};

export default page;
