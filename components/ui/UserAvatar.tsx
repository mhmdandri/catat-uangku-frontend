"use client";

import Image from "next/image";
import { useState } from "react";
import { resolveAvatarUrl } from "@/lib/avatar";

type Props = {
  src?: string | null;
  initial: string;
  alt?: string;
  size: number;
  sizes?: string;
  priority?: boolean;
  className: string;
  fallbackClassName: string;
};

/** Renders a profile avatar image and resets error state automatically whenever `src` changes. */
export function UserAvatar({
  src,
  initial,
  alt = "Avatar",
  size,
  sizes,
  priority = false,
  className,
  fallbackClassName,
}: Props) {
  const resolvedSrc = resolveAvatarUrl(src);
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const showImage = Boolean(resolvedSrc && failedSrc !== resolvedSrc);

  if (showImage && resolvedSrc) {
    return (
      <Image
        key={resolvedSrc}
        src={resolvedSrc}
        alt={alt}
        width={size}
        height={size}
        sizes={sizes}
        unoptimized
        priority={priority}
        className={className}
        onError={() => setFailedSrc(resolvedSrc)}
      />
    );
  }

  return <div className={fallbackClassName}>{initial}</div>;
}
