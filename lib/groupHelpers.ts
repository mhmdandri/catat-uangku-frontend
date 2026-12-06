import type { Group, GroupMember, GroupRole } from "@/lib/types/group";

export const GROUP_PRESET_TYPES = [
  "Keluarga",
  "Pasangan",
  "Liburan",
  "Kost / Rumah",
  "Proyek",
  "Lainnya",
] as const;

/** Returns only active members for a group. */
export function getActiveGroupMembers(group: Group): GroupMember[] {
  if (!group.members?.length) return [];
  return group.members.filter((member) => member.is_active);
}

/** Resolves the current user's active role inside a group. */
export function getUserGroupRole(
  group: Group,
  userId?: string
): GroupRole | undefined {
  if (!userId) return undefined;
  return getActiveGroupMembers(group).find((member) => member.user_id === userId)
    ?.role;
}

/** Filters groups by search query against group name, group type, or active members. */
export function searchGroups(groups: Group[], searchQuery: string): Group[] {
  const normalizedQuery = searchQuery.trim().toLowerCase();
  if (!normalizedQuery) return groups;

  return groups.filter((group) => {
    const matchesGroup =
      group.name.toLowerCase().includes(normalizedQuery) ||
      group.type.toLowerCase().includes(normalizedQuery);
    if (matchesGroup) return true;

    return getActiveGroupMembers(group).some(
      (member) =>
        (member.user_name ?? "").toLowerCase().includes(normalizedQuery) ||
        (member.user_email ?? "").toLowerCase().includes(normalizedQuery)
    );
  });
}
