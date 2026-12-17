"use client";

import React from "react";
import Image, { type ImageProps } from "next/image";

export interface ProtectedImageProps extends ImageProps {
  wrapperClassName?: string;
}

const preventExtraction = (e: React.SyntheticEvent) => {
  e.preventDefault();
};

/**
 * Envuelve `next/image` con 3 capas contra extracción:
 * 1) Reglas CSS (.lk-no-extract / img[src*="/api/media/"])
 * 2) Bloqueo JS de contextmenu / dragstart y draggable=false
 * 3) Escudo transparente en el DOM (.lk-img-shield) sin interceptar eventos onClick del padre
 */
export default function ProtectedImage({
  className = "",
  wrapperClassName = "",
  fill,
  alt,
  ...props
}: ProtectedImageProps) {
  const baseWrapperClass = fill
    ? "relative z-0 block w-full h-full"
    : "relative z-0 inline-flex items-center justify-center";

  return (
    <span
      className={`${baseWrapperClass} ${wrapperClassName}`.trim()}
      onContextMenu={preventExtraction}
      onDragStart={preventExtraction}
    >
      <Image
        {...props}
        fill={fill}
        alt={alt}
        draggable={false}
        onContextMenu={preventExtraction}
        onDragStart={preventExtraction}
        className={`lk-no-extract ${className}`.trim()}
      />
      <span
        className="lk-img-shield"
        aria-hidden="true"
        draggable={false}
        onContextMenu={preventExtraction}
        onDragStart={preventExtraction}
      />
    </span>
  );
}
