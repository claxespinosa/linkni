import type { NextRequest } from "next/server";

function parseHostname(rawUrlOrHost: string | null | undefined): string | null {
  if (!rawUrlOrHost) return null;
  const trimmed = rawUrlOrHost.trim();
  if (!trimmed) return null;

  try {
    const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    const parsed = new URL(candidate);
    return parsed.hostname.toLowerCase();
  } catch {
    return null;
  }
}

/**
 * Construye el conjunto de hostnames permitidos para servir media white-label.
 */
export function getAllowedMediaHosts(requestHostname?: string | null): Set<string> {
  const hosts = new Set<string>();

  const reqHost = parseHostname(requestHostname);
  if (reqHost) hosts.add(reqHost);

  if (process.env.NODE_ENV !== "production") {
    hosts.add("localhost");
    hosts.add("127.0.0.1");
  }

  const siteHost = parseHostname(process.env.NEXT_PUBLIC_SITE_URL);
  if (siteHost) hosts.add(siteHost);

  const vercelHost = parseHostname(process.env.VERCEL_URL);
  if (vercelHost) hosts.add(vercelHost);

  const extraHosts = process.env.ALLOWED_MEDIA_HOSTS;
  if (extraHosts) {
    for (const entry of extraHosts.split(",")) {
      const parsed = parseHostname(entry);
      if (parsed) hosts.add(parsed);
    }
  }

  return hosts;
}

/**
 * Valida estrictamente que `referer` sea una URL HTTP(S) válida cuyo `new URL(referer).hostname`
 * pertenezca a la lista de hosts permitidos.
 */
export function isAllowedRefererUrl(
  referer: string | null | undefined,
  request: NextRequest
): boolean {
  if (!referer) return false;

  let hostname: string;
  try {
    const parsed = new URL(referer);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return false;
    }
    hostname = parsed.hostname.toLowerCase();
  } catch {
    return false;
  }

  const requestHostHeader =
    request.headers.get("x-forwarded-host") ||
    request.headers.get("host") ||
    request.nextUrl.hostname;

  const allowedHosts = getAllowedMediaHosts(requestHostHeader);
  if (allowedHosts.has(hostname)) {
    return true;
  }

  // Subdominios de preview en Vercel (*.vercel.app)
  if (hostname.endsWith(".vercel.app") && hostname.length > ".vercel.app".length) {
    return true;
  }

  return false;
}
