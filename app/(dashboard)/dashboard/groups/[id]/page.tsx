import GroupDetailView from "@/components/groups/GroupDetailView";

type PageProps = {
  params: Promise<{ id: string }>;
};

const page = async ({ params }: PageProps) => {
  const { id } = await params;
  return <GroupDetailView groupId={id} />;
};

export default page;
