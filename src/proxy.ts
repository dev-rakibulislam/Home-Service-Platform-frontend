import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import {
  ACCESS_TOKEN_COOKIE,
  getRoleDashboardPath,
  isUserRole,
  REFRESH_TOKEN_COOKIE,
  type UserRole,
} from "@/lib/auth";

const AUTH_PAGES = new Set(["/login", "/register"]);

const PROTECTED_ROLE_BY_PREFIX: Array<{
  prefix: string;
  role: UserRole;
}> = [
  { prefix: "/dashboard/customer", role: "CUSTOMER" },
  { prefix: "/dashboard/technician", role: "TECHNICIAN" },
  { prefix: "/dashboard/admin", role: "ADMIN" },
];

type SessionResponse = {
  data?: {
    role?: unknown;
  };
};

function matchesPrefix(pathname: string, prefix: string) {
  return pathname === prefix || pathname.startsWith(`${prefix}/`);
}

function getRequiredRole(pathname: string): UserRole | null {
  return (
    PROTECTED_ROLE_BY_PREFIX.find(({ prefix }) =>
      matchesPrefix(pathname, prefix),
    )?.role ?? null
  );
}

function clearAuthCookies(response: NextResponse) {
  for (const name of [ACCESS_TOKEN_COOKIE, REFRESH_TOKEN_COOKIE]) {
    response.cookies.set(name, "", {
      httpOnly: true,
      maxAge: 0,
      path: "/",
      sameSite: "lax",
      secure: true,
    });
  }
}

function redirectToLogin(request: NextRequest) {
  const loginUrl = new URL("/login", request.url);
  loginUrl.searchParams.set(
    "callbackUrl",
    `${request.nextUrl.pathname}${request.nextUrl.search}`,
  );

  const response = NextResponse.redirect(loginUrl);
  clearAuthCookies(response);
  return response;
}

function redirectToDashboard(request: NextRequest, role: UserRole) {
  return NextResponse.redirect(
    new URL(getRoleDashboardPath(role), request.url),
  );
}

/**
 * Validates the httpOnly accessToken cookie directly against the backend.
 * The cookie is not readable by client-side JavaScript, and the role is never
 * trusted from client state or unverified JWT decoding.
 */
async function getAuthenticatedRole(token: string): Promise<UserRole | null> {
  const baseUrl = process.env.NEXT_PUBLIC_BACKEND_BASE_URL;

  if (!baseUrl) {
    return null;
  }

  try {
    const response = await fetch(`${baseUrl.replace(/\/$/, "")}/auth/me`, {
      method: "GET",
      headers: {
        accept: "application/json",
        cookie: `${ACCESS_TOKEN_COOKIE}=${token}`,
      },
      cache: "no-store",
    });

    if (!response.ok) {
      return null;
    }

    const body = (await response.json()) as SessionResponse;
    const role = body?.data?.role;

    return isUserRole(role) ? role : null;
  } catch {
    return null;
  }
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const isAuthPage = AUTH_PAGES.has(pathname);
  const token = request.cookies.get(ACCESS_TOKEN_COOKIE)?.value;

  if (!token) {
    if (isAuthPage) {
      return NextResponse.next();
    }

    return redirectToLogin(request);
  }

  const role = await getAuthenticatedRole(token);

  if (!role) {
    if (isAuthPage) {
      const response = NextResponse.next();
      clearAuthCookies(response);
      return response;
    }

    return redirectToLogin(request);
  }

  if (isAuthPage) {
    return redirectToDashboard(request, role);
  }

  const requiredRole = getRequiredRole(pathname);

  if (!requiredRole) {
    if (pathname === "/dashboard" || pathname === "/dashboard/") {
      return redirectToDashboard(request, role);
    }

    return NextResponse.next();
  }

  if (requiredRole !== role) {
    return redirectToDashboard(request, role);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/dashboard", "/dashboard/:path*", "/login", "/register"],
};
