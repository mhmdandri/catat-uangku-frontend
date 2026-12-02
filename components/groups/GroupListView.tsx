import { Plus, Users } from "lucide-react";
import GroupCard from "./GroupCard";
import { Button } from "../ui/button";
import type { Group, GroupMember, GroupRole } from "@/lib/types/group";

type Props = {
  groups: Group[];
  getGroupMembers: (groupId: string) => GroupMember[];
  getMyRole?: (groupId: string) => GroupRole | undefined;
  isGroupAdmin?: (groupId: string) => boolean;
  onSelectGroup: (groupId: string) => void;
  onOpenAddGroup?: () => void;
};

export default function GroupListView({
  groups,
  getGroupMembers,
  getMyRole,
  isGroupAdmin,
  onSelectGroup,
  onOpenAddGroup,
}: Props) {
  if (groups.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-card py-14 px-6 text-center">
        <div className="mb-3 rounded-full bg-emerald-500/10 p-4 text-emerald-600 dark:text-emerald-400">
          <Users className="h-8 w-8" />
        </div>
        <h3 className="text-base font-semibold text-foreground">
          Belum ada grup
        </h3>
        <p className="mt-1 max-w-sm text-sm text-muted-foreground">
          Buat grup keuangan bersama keluarga, pasangan, atau teman untuk
          mencatat transaksi bersama.
        </p>
        {onOpenAddGroup && (
          <Button onClick={onOpenAddGroup} className="mt-4 gap-2">
            <Plus className="h-4 w-4" />
            Buat Grup Baru
          </Button>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="grid gap-4 sm:gap-6 md:grid-cols-2 xl:grid-cols-3">
        {groups.map((g) => (
          <GroupCard
            key={g.id}
            group={g}
            members={getGroupMembers(g.id)}
            myRole={getMyRole?.(g.id)}
            isAdmin={isGroupAdmin?.(g.id) ?? false}
            onSelect={onSelectGroup}
          />
        ))}
      </div>
    </div>
  );
}
