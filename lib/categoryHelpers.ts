import type { Scope } from "@/lib/types/account";
import type { Category } from "@/lib/types/category";
import type { TransactionType } from "@/lib/types/transaction";

const categoryNameCollator = new Intl.Collator("id", {
  sensitivity: "base",
  numeric: true,
});

export function compareCategoriesByName(a: Category, b: Category): number {
  const byName = categoryNameCollator.compare(a.name.trim(), b.name.trim());
  if (byName !== 0) return byName;
  return a.id.localeCompare(b.id);
}

export function prepareScopedCategories(
  categories: Category[],
  options: {
    type: TransactionType;
    scope: Scope;
    groupId?: string | null;
    userId?: string | null;
    selectedCategory?: Category;
  }
): { categories: Category[]; groupCategoryCount: number } {
  const { type, scope, groupId, userId, selectedCategory } = options;
  const isGroupScope = scope === "group" && Boolean(groupId);

  const scoped = categories.filter((cat) => {
    if (cat.type !== type) return false;
    if (isGroupScope) {
      return cat.group_id === groupId || (!cat.group_id && !cat.owner_user_id);
    }
    if (!cat.group_id) {
      return !cat.owner_user_id || !userId || cat.owner_user_id === userId;
    }
    return userId ? cat.owner_user_id === userId : Boolean(cat.owner_user_id);
  });

  const deduped: Category[] = [];
  const seen = new Set<string>();
  for (const cat of scoped) {
    if (seen.has(cat.id)) continue;
    seen.add(cat.id);
    deduped.push(cat);
  }

  if (
    selectedCategory &&
    selectedCategory.type === type &&
    !seen.has(selectedCategory.id)
  ) {
    deduped.unshift(selectedCategory);
  }

  const sorted = [...deduped].sort(compareCategoriesByName);
  const groupCategoryCount = isGroupScope
    ? sorted.filter((cat) => cat.group_id === groupId).length
    : 0;

  return { categories: sorted, groupCategoryCount };
}

export function canDeleteCategory(
  category: Category,
  options: {
    userId?: string | null;
    scope: Scope;
    groupId?: string | null;
    isGroupAdmin?: boolean;
  }
): boolean {
  const { userId, scope, groupId, isGroupAdmin = false } = options;
  if (!userId) return false;

  if (category.group_id) {
    if (scope !== "group" || !groupId || category.group_id !== groupId) {
      return false;
    }
    if (category.owner_user_id) {
      return category.owner_user_id === userId;
    }
    return isGroupAdmin;
  }

  if (scope !== "personal") {
    return false;
  }

  if (category.owner_user_id) {
    return category.owner_user_id === userId;
  }

  return false;
}
