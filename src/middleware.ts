import { createServerClient } from "@supabase/ssr";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

function copySupabaseCookies(from: NextResponse, to: NextResponse) {
  from.cookies.getAll().forEach((cookie) => {
    to.cookies.set(cookie);
  });
  return to;
}

export async function middleware(request: NextRequest) {
  const url = request.nextUrl;

  // 1. Bloquear acceso directo al endpoint nativo /_next/image (se usa loader custom /api/media/)
  if (url.pathname.startsWith("/_next/image")) {
    return new NextResponse(
      "Acceso denegado. Este activo está protegido por Linkni.",
      { status: 403 }
    );
  }

  // 2. Protección server-side de rutas autenticadas (/dashboard y /login)
  const isDashboardRoute =
    url.pathname === "/dashboard" || url.pathname.startsWith("/dashboard/");
  const isLoginRoute = url.pathname === "/login" || url.pathname.startsWith("/login/");

  if (isDashboardRoute || isLoginRoute) {
    let supabaseResponse = NextResponse.next({ request });

    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL || "https://placeholder.supabase.co",
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "placeholder-key",
      {
        cookies: {
          getAll() {
            return request.cookies.getAll();
          },
          setAll(cookiesToSet) {
            cookiesToSet.forEach(({ name, value }) => {
              request.cookies.set(name, value);
            });
            supabaseResponse = NextResponse.next({ request });
            cookiesToSet.forEach(({ name, value, options }) => {
              supabaseResponse.cookies.set(name, value, options);
            });
          },
        },
      }
    );

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (isDashboardRoute && !user) {
      const loginUrl = new URL("/login", request.url);
      return copySupabaseCookies(supabaseResponse, NextResponse.redirect(loginUrl));
    }

    if (isLoginRoute && user) {
      const isRecoveryFlow =
        url.searchParams.get("reset") === "true" ||
        url.searchParams.get("type") === "recovery" ||
        url.searchParams.has("code") ||
        url.searchParams.has("token_hash");

      if (!isRecoveryFlow) {
        const dashboardUrl = new URL("/dashboard", request.url);
        return copySupabaseCookies(
          supabaseResponse,
          NextResponse.redirect(dashboardUrl)
        );
      }
    }

    return supabaseResponse;
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/_next/image", "/dashboard", "/dashboard/:path*", "/login"],
};
