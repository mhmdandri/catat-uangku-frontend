import React, { useMemo, useState } from "react";
import type { Category } from "@/lib/types/category";
import type { TransactionType } from "@/lib/types/transaction";
import {
  Check,
  Plus,
  Search,
  Trash2,
  X,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import CategoryIcon from "./ui/CategoryIcon";
import { getAdaptiveCategoryColorVars } from "@/lib/categoryColor";
import { compareCategoriesByName } from "@/lib/categoryHelpers";

interface CategoryPickerProps {
  data: Category[];
  selectedCategory?: Category;
  onSelectCategory: (category: Category) => void;
  type?: TransactionType;
  showAddNew?: boolean;
  onAddNew?: () => void;
  canDeleteCategory?: (category: Category) => boolean;
  onDeleteCategory?: (category: Category) => void;
  initialVisibleCount?: number;
  step?: number;
}

export const CategoryPicker: React.FC<CategoryPickerProps> = ({
  data: categories,
  selectedCategory,
  onSelectCategory,
  showAddNew = true,
  onAddNew,
  canDeleteCategory,
  onDeleteCategory,
  initialVisibleCount,
}) => {
  const [searchQuery, setSearchQuery] = useState("");
  const [showSearch] = useState(true);
  const resolvedInitialVisibleCount = initialVisibleCount ?? 3;
  const [isExpanded, setIsExpanded] = useState(false);

  const filteredCategories = useMemo(() => {
    return categories
      .filter((cat) =>
        cat.name.toLowerCase().includes(searchQuery.toLowerCase())
      )
      .sort(compareCategoriesByName);
  }, [categories, searchQuery]);

  const isSearching = searchQuery.trim().length > 0;
  const hasMoreCategories =
    !isSearching && filteredCategories.length > resolvedInitialVisibleCount;

  const visibleCategories = useMemo(() => {
    if (isSearching || isExpanded) return filteredCategories;
    return filteredCategories.slice(0, resolvedInitialVisibleCount);
  }, [
    filteredCategories,
    isExpanded,
    isSearching,
    resolvedInitialVisibleCount,
  ]);

  const canShowMore = hasMoreCategories && !isExpanded;
  const canShowLess = hasMoreCategories && isExpanded;
  const shouldShowAdd =
    showAddNew && !!onAddNew && (isSearching || isExpanded || !hasMoreCategories);

  return (
    <div className="space-y-3">
      {/* Search Bar */}
      {showSearch && (
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              if (e.target.value.trim().length === 0) {
                setIsExpanded(false);
              }
            }}
            placeholder="Cari kategori..."
            className="w-full rounded-lg border border-gray-300 py-2 pl-10 pr-10 text-sm focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
          />
          {searchQuery && (
            <button
              onClick={() => {
                setSearchQuery("");
                setIsExpanded(false);
              }}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
              type="button"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      )}
      <div className="grid grid-cols-3 gap-2">
        {visibleCategories.map((category) => {
          const isSelected = selectedCategory?.id === category.id;
          const isDeletable =
            Boolean(onDeleteCategory) && Boolean(canDeleteCategory?.(category));
          const adaptiveVars = category.color
            ? getAdaptiveCategoryColorVars(category.color)
            : undefined;
          return (
            <div key={category.id} className="group/cat relative">
              <button
                onClick={() => onSelectCategory(category)}
                type="button"
                className={`group relative flex h-full w-full flex-col items-center gap-1 rounded-lg border p-2 transition ${
                  isSelected
                    ? "border-emerald-600 bg-emerald-50 dark:bg-emerald-950/40"
                    : "border-border bg-background hover:bg-accent"
                }`}
              >
                {isSelected && (
                  <div className="absolute right-1 top-1 flex h-4 w-4 items-center justify-center rounded-full bg-emerald-600">
                    <Check className="h-2.5 w-2.5 text-white" />
                  </div>
                )}

                <div
                  className={`category-adaptive flex h-9 w-9 items-center justify-center rounded-lg bg-muted transition-transform duration-200 ${
                    isSelected ? "scale-110" : "group-hover:scale-105"
                  }`}
                  style={
                    adaptiveVars
                      ? {
                          ...adaptiveVars,
                          backgroundColor: "var(--category-color)",
                        }
                      : undefined
                  }
                >
                  <CategoryIcon
                    iconName={category.icon}
                    color={
                      adaptiveVars ? "var(--category-contrast)" : undefined
                    }
                    size={18}
                    showBackground={false}
                    adaptToTheme={!adaptiveVars}
                  />
                </div>

                <p
                  className={`line-clamp-2 text-center text-xs transition-colors ${
                    isSelected
                      ? "text-emerald-900 dark:text-emerald-300"
                      : "text-foreground/80"
                  }`}
                >
                  {category.name}
                </p>
              </button>

              {isDeletable && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onDeleteCategory?.(category);
                  }}
                  aria-label={`Hapus kategori ${category.name}`}
                  title="Hapus kategori"
                  className={`absolute left-1 top-1 z-10 flex h-6 w-6 items-center justify-center rounded-full border border-border bg-background/95 text-muted-foreground shadow-sm transition hover:border-red-200 hover:bg-red-50 hover:text-red-600 focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500/40 dark:hover:border-red-900 dark:hover:bg-red-950/60 dark:hover:text-red-400 ${
                    isSelected
                      ? "opacity-100"
                      : "opacity-100 sm:opacity-0 sm:group-hover/cat:opacity-100"
                  }`}
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              )}
            </div>
          );
        })}

        {shouldShowAdd && (
          <button
            onClick={onAddNew}
            type="button"
            className="group flex flex-col items-center gap-1 rounded-lg border border-dashed border-border bg-muted/40 p-2 transition hover:border-emerald-500/60 hover:bg-emerald-500/10"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-muted transition group-hover:bg-emerald-500/15">
              <Plus className="h-5 w-5 text-muted-foreground transition-colors group-hover:text-emerald-600 dark:group-hover:text-emerald-400" />
            </div>
            <p className="text-center text-xs text-muted-foreground transition-colors group-hover:text-emerald-700 dark:group-hover:text-emerald-400">
              Tambah
            </p>
          </button>
        )}
      </div>

      {(canShowMore || canShowLess) && (
        <div className="flex items-center justify-center gap-2">
          {canShowMore ? (
            <button
              type="button"
              onClick={() => setIsExpanded(true)}
              className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
            >
              lebih banyak <ChevronDown className="h-4 w-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setIsExpanded(false)}
              className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
            >
              lebih sedikit <ChevronUp className="h-4 w-4" />
            </button>
          )}
        </div>
      )}

      {filteredCategories.length === 0 && (
        <div className="text-center">
          <Search className="mx-auto mb-3 h-10 w-10 text-gray-300" />
          <p className="text-sm text-gray-500">Kategori tidak ditemukan</p>
          <p className="text-xs text-gray-400">Coba kata kunci lain</p>
        </div>
      )}
    </div>
  );
};
