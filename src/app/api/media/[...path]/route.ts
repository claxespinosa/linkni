import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { isAllowedRefererUrl } from "../../../../lib/allowed-hosts";

const ALLOWED_BUCKET = "business-assets";

const SOCIAL_PREVIEW_CRAWLERS = [
  "WhatsApp",
  "facebookexternalhit",
  "Twitterbot",
  "LinkedInBot",
  "TelegramBot",
];

function decodeSegmentStrict(raw: string): string | null {
  try {
    const hasPercentEncoding = /%[0-9a-fA-F]{2}/.test(raw);
    const decoded = hasPercentEncoding ? decodeURIComponent(raw) : raw;

    // Rechazar doble codificación (ej. %252e)
    if (/%[0-9a-fA-F]{2}/.test(decoded)) return null;
    if (!decoded || decoded === "." || decoded === "..") return null;
    if (
      decoded.includes("..") ||
      decoded.includes("/") ||
      decoded.includes("\\") ||
      /[\x00-\x1f\x7f]/.test(decoded)
    ) {
      return null;
    }
    return decoded;
  } catch {
    return null;
  }
}

function validateMediaPath(rawSegments: string[]): string[] | null {
  if (!Array.isArray(rawSegments) || rawSegments.length < 2) {
    return null;
  }

  const decodedSegments: string[] = [];
  for (const seg of rawSegments) {
    const decoded = decodeSegmentStrict(seg);
    if (!decoded) return null;
    decodedSegments.push(decoded);
  }

  if (decodedSegments[0] !== ALLOWED_BUCKET) {
    return null;
  }

  return decodedSegments;
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ path: string[] }> }
) {
  try {
    // 1. Lista blanca estricta: solo carga embebida same-origin o crawlers de preview social
    const fetchDest = request.headers.get("sec-fetch-dest")?.toLowerCase() ?? null;
    const fetchMode = request.headers.get("sec-fetch-mode")?.toLowerCase() ?? null;
    const fetchSite = request.headers.get("sec-fetch-site")?.toLowerCase() ?? null;
    const referer = request.headers.get("referer");
    const userAgent = request.headers.get("user-agent") || "";

    const hasSecFetchHeaders = Boolean(fetchDest || fetchMode || fetchSite);
    const isSocialCrawler =
      !hasSecFetchHeaders &&
      SOCIAL_PREVIEW_CRAWLERS.some((bot) => userAgent.includes(bot));

    if (!isSocialCrawler) {
      if (
        fetchDest !== "image" ||
        fetchMode === "navigate" ||
        fetchSite !== "same-origin" ||
        !referer ||
        !isAllowedRefererUrl(referer, request)
      ) {
        return new NextResponse("Acceso denegado por seguridad", {
          status: 403,
          headers: {
            "Cache-Control": "private, no-store",
            Vary: "Accept, Sec-Fetch-Dest, Sec-Fetch-Mode, Sec-Fetch-Site, Referer",
          },
        });
      }
    }

    const { path } = await params;
    const safeSegments = validateMediaPath(path);

    if (!safeSegments) {
      return new NextResponse(
        "Acceso denegado: ruta de activo inválida o bucket no permitido",
        {
          status: 403,
          headers: {
            "Cache-Control": "private, no-store",
          },
        }
      );
    }

    const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/$/, "");
    const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!SUPABASE_URL || !SERVICE_KEY) {
      return new NextResponse("Falta configuración de entorno", { status: 500 });
    }

    // 2. Conexión AUTENTICADA al bucket privado business-assets
    const encodedPath = safeSegments.map((seg) => encodeURIComponent(seg)).join("/");
    const supabaseUrl = `${SUPABASE_URL}/storage/v1/object/authenticated/${encodedPath}`;

    const response = await fetch(supabaseUrl, {
      headers: {
        Authorization: `Bearer ${SERVICE_KEY}`,
      },
    });

    if (!response.ok) {
      return new NextResponse("Archivo no encontrado o sin permisos", {
        status: 404,
        headers: {
          "Cache-Control": "private, no-store",
        },
      });
    }

    const imageBuffer = await response.arrayBuffer();

    // 3. Content-Type explícito sin caché pública/CDN para evitar bypass en pestaña nueva
    let contentType = "image/jpeg";
    const rawFileName = safeSegments[safeSegments.length - 1] || "imagen.jpg";
    const fileName = rawFileName.replace(/["\r\n]/g, "");
    const ext = fileName.split(".").pop()?.toLowerCase();

    if (ext === "png") contentType = "image/png";
    else if (ext === "webp") contentType = "image/webp";
    else if (ext === "gif") contentType = "image/gif";
    else if (ext === "svg") contentType = "image/svg+xml";

    return new NextResponse(imageBuffer, {
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "private, no-store",
        Vary: "Accept, Sec-Fetch-Dest, Sec-Fetch-Mode, Sec-Fetch-Site, Referer",
        "X-Content-Type-Options": "nosniff",
        "Content-Disposition": `inline; filename="${fileName}"`,
      },
    });
  } catch (error) {
    console.error("Error en Route Handler de medios:", error);
    return new NextResponse("Error interno del servidor de medios", {
      status: 500,
    });
  }
}
