"use client";

import { useState } from "react";

import Image from "next/image";

import { cn } from "@/lib/cn";

import { getMonogram } from "../_lib/monogram";

export type ProductThumbVariant = "row" | "phone" | "card";

const ALLOWED_THUMBNAIL_HOST = "cdn.dummyjson.com";

const boxClasses: Record<ProductThumbVariant, string> = {
  row: "size-9 rounded-8",
  phone: "size-14 rounded-12",
  card: "h-30 w-full rounded-12",
};

const initialsClasses: Record<ProductThumbVariant, string> = {
  row: "text-caption font-semibold",
  phone: "text-small font-semibold",
  card: "text-h2",
};

const imageSizes: Record<ProductThumbVariant, string> = {
  row: "36px",
  phone: "56px",
  card: "(min-width: 1024px) 316px, (min-width: 768px) 352px, 358px",
};

function canRenderThumbnail(url: string): boolean {
  const trimmed = url.trim();
  if (trimmed.length === 0) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:" && parsed.hostname === ALLOWED_THUMBNAIL_HOST;
  } catch {
    return false;
  }
}

export type ProductThumbProps = {
  title: string;
  thumbnail: string;
  variant?: ProductThumbVariant;
  className?: string;
};

export function ProductThumb({ title, thumbnail, variant = "row", className }: ProductThumbProps) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const renderImage = canRenderThumbnail(thumbnail) && failedUrl !== thumbnail;

  return (
    <span
      className={cn(
        "relative flex shrink-0 items-center justify-center overflow-hidden bg-warm-50",
        boxClasses[variant],
        className,
      )}
    >
      {renderImage ? (
        <Image
          src={thumbnail}
          alt=""
          fill
          sizes={imageSizes[variant]}
          className="object-cover"
          onError={() => setFailedUrl(thumbnail)}
        />
      ) : (
        <span
          aria-hidden="true"
          className={cn("text-ink-400 select-none", initialsClasses[variant])}
        >
          {getMonogram(title)}
        </span>
      )}
    </span>
  );
}
