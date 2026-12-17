"use client";

import { useState } from "react";

import Image from "next/image";

import { getMonogram } from "../_lib/monogram";
import {
  canRenderThumbnail,
  thumbBoxClassName,
  thumbImageSize,
  thumbInitialsClassName,
  type ProductThumbVariant,
} from "../_lib/product-thumb";

export type { ProductThumbVariant };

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
    <span className={thumbBoxClassName(variant, className)}>
      {renderImage ? (
        <Image
          src={thumbnail}
          alt=""
          fill
          sizes={thumbImageSize(variant)}
          className="object-cover"
          onError={() => setFailedUrl(thumbnail)}
        />
      ) : (
        <span
          aria-hidden="true"
          className={thumbInitialsClassName(variant)}
        >
          {getMonogram(title)}
        </span>
      )}
    </span>
  );
}
