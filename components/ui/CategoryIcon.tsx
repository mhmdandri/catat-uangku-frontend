import React from "react";
import * as LucideIcons from "lucide-react";
import { LucideIcon } from "lucide-react";
import {
  DEFAULT_CATEGORY_COLOR,
  getAdaptiveCategoryColorVars,
  normalizeHexColor,
} from "@/lib/categoryColor";

interface CategoryIconProps {
  iconName?: string | null;
  color?: string | null;
  size?: number;
  className?: string;
  showBackground?: boolean;
  adaptToTheme?: boolean;
}

const CategoryIcon: React.FC<CategoryIconProps> = ({
  iconName,
  color = DEFAULT_CATEGORY_COLOR,
  size = 20,
  className = "",
  showBackground = true,
  adaptToTheme = true,
}) => {
  const IconComponent =
    (iconName &&
      (LucideIcons[iconName as keyof typeof LucideIcons] as LucideIcon)) ||
    LucideIcons.Circle;

  const iconColor = color || DEFAULT_CATEGORY_COLOR;

  if (adaptToTheme) {
    const adaptiveVars = getAdaptiveCategoryColorVars(iconColor);

    if (showBackground) {
      return (
        <div
          className={`category-adaptive inline-flex items-center justify-center rounded-lg ${className}`}
          style={{
            ...adaptiveVars,
            backgroundColor: "var(--category-bg)",
            padding: "8px",
            minWidth: "40px",
            minHeight: "40px",
          }}
        >
          <IconComponent
            size={size}
            color="currentColor"
            strokeWidth={2}
            style={{ color: "var(--category-color)" }}
          />
        </div>
      );
    }

    return (
      <IconComponent
        size={size}
        color="currentColor"
        strokeWidth={2}
        className={`category-adaptive ${className}`}
        style={{
          ...adaptiveVars,
          color: "var(--category-color)",
        }}
      />
    );
  }

  if (showBackground) {
    const normalizedHex = normalizeHexColor(iconColor);
    const backgroundColor = normalizedHex
      ? `${normalizedHex}20`
      : `color-mix(in srgb, ${iconColor} 12%, transparent)`;

    return (
      <div
        className={`inline-flex items-center justify-center rounded-lg ${className}`}
        style={{
          backgroundColor,
          padding: "8px",
          minWidth: "40px",
          minHeight: "40px",
        }}
      >
        <IconComponent
          size={size}
          color="currentColor"
          strokeWidth={2}
          style={{ color: iconColor }}
        />
      </div>
    );
  }

  return (
    <IconComponent
      size={size}
      color="currentColor"
      strokeWidth={2}
      className={className}
      style={{ color: iconColor }}
    />
  );
};

export default CategoryIcon;
