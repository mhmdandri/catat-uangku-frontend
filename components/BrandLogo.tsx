import Image from "next/image";
import { cn } from "@/lib/utils";

type BrandLogoProps = {
  variant?: "horizontal" | "stacked";
  size?: "sm" | "md" | "lg";
  priority?: boolean;
  className?: string;
};

const horizontalSizes = {
  sm: {
    icon: "h-8 w-8",
    text: "text-lg",
    gap: "gap-2",
  },
  md: {
    icon: "h-9 w-9",
    text: "text-xl sm:text-2xl",
    gap: "gap-2.5",
  },
  lg: {
    icon: "h-10 w-10 sm:h-11 sm:w-11",
    text: "text-2xl sm:text-3xl",
    gap: "gap-3",
  },
} as const;

const stackedSizes = {
  sm: "h-14 w-auto",
  md: "h-20 w-auto sm:h-24",
  lg: "h-24 w-auto sm:h-28 lg:h-32",
} as const;

export function BrandLogo({
  variant = "horizontal",
  size = "md",
  priority = false,
  className,
}: BrandLogoProps) {
  if (variant === "stacked") {
    const imgClass = cn(stackedSizes[size], "object-contain select-none");
    return (
      <span className={cn("inline-flex items-center justify-center", className)}>
        <Image
          src="/logo_light.png"
          alt="Natakas"
          width={768}
          height={607}
          priority={priority}
          className={cn(imgClass, "block dark:hidden")}
        />
        <Image
          src="/logo_dark.png"
          alt="Natakas"
          width={768}
          height={607}
          priority={priority}
          className={cn(imgClass, "hidden dark:block")}
        />
      </span>
    );
  }

  const s = horizontalSizes[size];
  return (
    <span className={cn("inline-flex items-center select-none", s.gap, className)}>
      <Image
        src="/logo_icon.png"
        alt="Natakas"
        width={512}
        height={512}
        priority={priority}
        className={cn(s.icon, "shrink-0 object-contain")}
      />
      <span
        className={cn(
          s.text,
          "font-bold leading-none tracking-tight text-emerald-950 dark:text-white"
        )}
      >
        natakas
      </span>
    </span>
  );
}
