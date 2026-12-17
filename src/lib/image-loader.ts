export interface ImageLoaderParams {
  src: string;
  width: number;
  quality?: number;
}

/**
 * Loader global de `next/image` para Linkni.
 * Evita exponer `/_next/image` y genera URLs limpias sobre `/api/media/`.
 */
export default function linkniImageLoader({
  src,
  width,
  quality,
}: ImageLoaderParams): string {
  if (!src) return "";

  if (src.startsWith("/api/media/")) {
    const separator = src.includes("?") ? "&" : "?";
    return `${src}${separator}w=${width}&q=${quality || 75}`;
  }

  return src;
}

/**
 * Convierte URLs o rutas de Supabase Storage (bucket privado) a la ruta local `/api/media/`.
 * Rutas estáticas locales (ej. `/img/...`) o externas no-Supabase se devuelven limpias.
 */
export function toMediaProxySrc(src: string): string {
  if (!src) return "";

  if (src.startsWith("/api/media/")) {
    return src;
  }

  if (src.startsWith("/business-assets/")) {
    return `/api/media${src}`;
  }

  if (src.startsWith("business-assets/")) {
    return `/api/media/${src}`;
  }

  if (
    src.includes("/object/public/") ||
    src.includes("/object/authenticated/")
  ) {
    let storagePath = src.includes("/object/public/")
      ? src.split("/object/public/")[1]
      : src.split("/object/authenticated/")[1];

    storagePath = storagePath.split("?")[0].replace(/^\/+/, "");
    if (!/\.(png|jpe?g|webp|gif|svg)$/i.test(storagePath)) {
      storagePath += ".png";
    }
    return `/api/media/${storagePath}`;
  }

  return src;
}
