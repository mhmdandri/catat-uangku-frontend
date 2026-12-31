"use client";

import { useEffect } from "react";
import { Plus, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { useDeviceStore } from "@/store/useDeviceStore";
import { useAssistantStore } from "@/store/useAssistantStore";

export type FloatingActionMenuOption = {
  id: string;
  label: string;
  icon: LucideIcon;
  badgeClass: string;
  labelClass?: string;
  disabled?: boolean;
  onSelect: () => void;
};

type Props = {
  options?: FloatingActionMenuOption[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onMainClick?: () => void;
  menuAriaLabel?: string;
  mainAriaLabel?: string;
  closeAriaLabel?: string;
  hasSubmenu?: boolean;
  disabled?: boolean;
  containerClassName?: string;
};

export function FloatingActionMenu({
  options = [],
  open,
  onOpenChange,
  onMainClick,
  menuAriaLabel = "Menu aksi",
  mainAriaLabel = "Tambah",
  closeAriaLabel = "Tutup menu",
  hasSubmenu = options.length > 0,
  disabled = false,
  containerClassName,
}: Props) {
  const isDesktop = useDeviceStore((state) => state.isDesktop);
  const isAssistantWidgetOpen = useAssistantStore((s) => s.isWidgetOpen);
  const setFabMenuOpen = useAssistantStore((s) => s.setFabMenuOpen);

  useEffect(() => {
    if (open && (isDesktop || isAssistantWidgetOpen)) {
      onOpenChange(false);
    }
  }, [open, isDesktop, isAssistantWidgetOpen, onOpenChange]);

  useEffect(() => {
    setFabMenuOpen(open && !isAssistantWidgetOpen);
  }, [open, isAssistantWidgetOpen, setFabMenuOpen]);

  useEffect(() => {
    return () => {
      setFabMenuOpen(false);
    };
  }, [setFabMenuOpen]);

  useEffect(() => {
    if (!open || isAssistantWidgetOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onOpenChange(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, isAssistantWidgetOpen, onOpenChange]);

  if (isAssistantWidgetOpen) {
    return null;
  }

  const handleMainPress = () => {
    if (disabled) return;
    if (onMainClick) {
      onMainClick();
      return;
    }
    if (hasSubmenu) {
      onOpenChange(!open);
    }
  };

  return (
    <>
      {open && (
        <div
          className="fixed inset-0 z-40 bg-black/30 backdrop-blur-[1px] lg:hidden"
          onClick={() => onOpenChange(false)}
          aria-hidden="true"
        />
      )}

      <div
        className={cn(
          "fixed right-4 bottom-[calc(6rem+env(safe-area-inset-bottom))] z-50 flex flex-col items-end gap-2.5 lg:hidden",
          containerClassName
        )}
      >
        {open && hasSubmenu && options.length > 0 && (
          <div
            className="-m-1 flex max-h-[calc(100dvh-10rem)] flex-col items-end gap-2 overflow-y-auto p-1"
            role="menu"
            aria-label={menuAriaLabel}
          >
            {options.map((option) => {
              const Icon = option.icon;
              return (
                <button
                  key={option.id}
                  type="button"
                  role="menuitem"
                  data-guide-target={`fab-option-${option.id}`}
                  disabled={disabled || option.disabled}
                  onClick={() => {
                    onOpenChange(false);
                    option.onSelect();
                  }}
                  className="flex items-center gap-2.5 rounded-full border border-border bg-card py-1.5 pl-3.5 pr-1.5 shadow-lg transition hover:bg-accent active:scale-95 disabled:pointer-events-none disabled:opacity-50"
                >
                  <span
                    className={cn(
                      "text-sm font-medium text-foreground",
                      option.labelClass
                    )}
                  >
                    {option.label}
                  </span>
                  <span
                    className={cn(
                      "flex h-9 w-9 items-center justify-center rounded-full",
                      option.badgeClass
                    )}
                  >
                    <Icon className="h-4 w-4" />
                  </span>
                </button>
              );
            })}
          </div>
        )}

        <button
          type="button"
          disabled={disabled}
          onClick={handleMainPress}
          data-guide-target={open ? "fab-close" : "fab-open"}
          aria-label={open ? closeAriaLabel : mainAriaLabel}
          aria-expanded={hasSubmenu ? open : undefined}
          className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-600 text-white shadow-lg transition hover:bg-emerald-700 active:scale-95 disabled:pointer-events-none disabled:opacity-50"
        >
          <Plus
            className={cn(
              "h-6 w-6 transition-transform duration-200",
              open && "rotate-45"
            )}
          />
        </button>
      </div>
    </>
  );
}
