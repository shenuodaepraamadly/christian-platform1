import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import {
  getSupabaseEnv,
  hasSupabaseAuthCookies,
} from "@/lib/supabase/env";

type CookieToSet = {
  name: string;
  value: string;
  options: CookieOptions;
};

const protectedRoutes = [
  "/home",
  "/profile",
  "/watch",
  "/books",
  "/fathers",
  "/admin",
  "/system-admin",
];

const authRoutes = ["/", "/login", "/signup"];

// OAuth callback must stay public — not listed in authRoutes or protectedRoutes
const publicRoutes = ["/auth/callback", "/banned", "/complete-profile"];

function isProtectedPath(pathname: string): boolean {
  return protectedRoutes.some((route) => pathname.startsWith(route));
}

function isAuthPath(pathname: string): boolean {
  return authRoutes.includes(pathname);
}

function isPublicPath(pathname: string): boolean {
  return publicRoutes.some(
    (route) => pathname === route || pathname.startsWith(`${route}/`)
  );
}

/**
 * WHY: Copying only name/value drops httpOnly/secure/sameSite and breaks Supabase session cookies on redirect.
 */
function copyCookies(source: NextResponse, target: NextResponse): void {
  source.cookies.getAll().forEach((cookie) => {
    target.cookies.set({
      name: cookie.name,
      value: cookie.value,
      path: cookie.path,
      domain: cookie.domain,
      maxAge: cookie.maxAge,
      expires: cookie.expires,
      httpOnly: cookie.httpOnly,
      secure: cookie.secure,
      sameSite: cookie.sameSite,
    });
  });
}

function isNetworkAuthError(message: string | undefined): boolean {
  if (!message) return false;
  const normalized = message.toLowerCase();
  return (
    normalized.includes("fetch failed") ||
    normalized.includes("failed to fetch") ||
    normalized.includes("network")
  );
}

/**
 * Resolves the current user for route guards.
 * WHY: Edge middleware often logs "fetch failed" on getUser(); fall back to cookie session so
 * a valid login is not treated as logged out.
 */
async function resolveMiddlewareUser(
  supabase: ReturnType<typeof createServerClient>
): Promise<{ id: string; user_metadata?: { name?: string; full_name?: string } } | null> {
  const {
    data: { user },
    error: getUserError,
  } = await supabase.auth.getUser();

  if (user) {
    return user;
  }

  if (getUserError && isNetworkAuthError(getUserError.message)) {
    console.log("MIDDLEWARE_GETUSER_NETWORK_ERROR:", getUserError.message);
    const {
      data: { session },
    } = await supabase.auth.getSession();
    return session?.user ?? null;
  }

  if (getUserError) {
    console.log("MIDDLEWARE_GETUSER_ERROR:", getUserError.message);
  }

  return null;
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  let supabaseResponse = NextResponse.next({ request });

  const { url, anonKey } = getSupabaseEnv();

  const supabase = createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet: CookieToSet[]) {
        cookiesToSet.forEach(({ name, value }) => {
          request.cookies.set(name, value);
        });
        supabaseResponse = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => {
          supabaseResponse.cookies.set(name, value, options);
        });
      },
    },
  });

  // SECURITY: Content Security Policy to prevent XSS attacks
  // Extract Supabase project ref from URL for CSP
  const supabaseProjectRef = url.match(/https:\/\/([^.]+)\.supabase\.co/)?.[1] || "";
  const cspHeader = [
    "default-src 'self'",
    "script-src 'self' 'unsafe-eval' 'unsafe-inline'",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob: https://*.supabase.co https://res.cloudinary.com https://www.svgrepo.com",
    "font-src 'self'",
    "connect-src 'self' https://*.supabase.co wss://*.supabase.co http://localhost:* ws://localhost:*",
    "media-src 'self' https://res.cloudinary.com blob: data:",
    "frame-src 'self' https://www.youtube.com https://youtube.com https://www.youtube-nocookie.com",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    "block-all-mixed-content",
    "upgrade-insecure-requests",
  ].join("; ");

  supabaseResponse.headers.set("Content-Security-Policy", cspHeader);
  supabaseResponse.headers.set("X-Content-Type-Options", "nosniff");
  supabaseResponse.headers.set("X-Frame-Options", "DENY");
  supabaseResponse.headers.set("X-XSS-Protection", "1; mode=block");
  supabaseResponse.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");

  let user: { id: string; user_metadata?: { name?: string; full_name?: string } } | null = null;

  // WHY: Skip Auth API when there is no session cookie (stops fetch-failed noise on /login for guests)
  if (hasSupabaseAuthCookies(request.cookies.getAll())) {
    user = await resolveMiddlewareUser(supabase);
    console.log("MIDDLEWARE_USER:", user?.id ?? "none");
  }

  if (!user && isProtectedPath(pathname)) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/login";
    const redirectResponse = NextResponse.redirect(loginUrl);
    copyCookies(supabaseResponse, redirectResponse);
    return redirectResponse;
  }

  // SECURITY: Force users with missing name to complete profile
  // This check runs after authentication but before allowing access to protected routes
  // WHY: Check JWT metadata instead of database to avoid Edge fetch caching race conditions
  // SELF-HEALING: Check both full_name and name (Google OAuth often sets name by default)
  if (user && isProtectedPath(pathname) && !isPublicPath(pathname)) {
    const userName = user.user_metadata?.full_name || user.user_metadata?.name;
    
    // If name is null/empty, force redirect to complete-profile
    if (!userName || userName.trim() === "") {
      console.log("MIDDLEWARE: user missing full_name/name in JWT metadata, forcing redirect to /complete-profile");
      const completeProfileUrl = request.nextUrl.clone();
      completeProfileUrl.pathname = "/complete-profile";
      const redirectResponse = NextResponse.redirect(completeProfileUrl);
      copyCookies(supabaseResponse, redirectResponse);
      return redirectResponse;
    }
  }

  if (user && isAuthPath(pathname) && !isPublicPath(pathname)) {
    const homeUrl = request.nextUrl.clone();
    homeUrl.pathname = "/home";
    const redirectResponse = NextResponse.redirect(homeUrl);
    copyCookies(supabaseResponse, redirectResponse);
    return redirectResponse;
  }

  // Check if user is banned and redirect to banned page
  if (user && pathname !== "/banned" && !isPublicPath(pathname)) {
    // We'll check ban status in the layout component instead of middleware
    // because middleware has limited database access
    // The ban check will happen in a server component
  }

  return supabaseResponse;
}

export const config = {
  matcher: [
    /*
     * WHY: Auth middleware must not run on static assets, Next internals, API routes,
     * or public files — avoids fetch noise and broken caching.
     */
    "/((?!_next|favicon.ico|images/|api/|\\.well-known|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|woff2?|ttf|otf|eot|css|js|map|avif|txt|xml)$).*)",
  ],
};
