import { createServerClient } from "@supabase/ssr"
import { NextResponse, type NextRequest } from "next/server"

export async function middleware(request: NextRequest) {
  let response = NextResponse.next({ request })

  const { pathname } = request.nextUrl
  const isAdminRoute = pathname.startsWith("/admin")
  const isStaffRoute = pathname.startsWith("/staff")
  const isAccountRoute = pathname.startsWith("/account")

  // Only refresh session and check auth for protected routes (/admin and /account)
  // This avoids running a remote Supabase network check and injecting cookie headers on public cached pages
  if (isAdminRoute || isStaffRoute || isAccountRoute) {
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          getAll() {
            return request.cookies.getAll()
          },
          setAll(cookiesToSet: Array<{ name: string; value: string; options?: any }>) {
            cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
            response = NextResponse.next({ request })
            cookiesToSet.forEach(({ name, value, options }) =>
              response.cookies.set(name, value, options)
            )
          },
        },
      }
    )

    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.redirect(new URL("/login", request.url))
    }
  }

  // Capture affiliate ref code — store in cookie for 30 days only if ref param is present
  const refCode = request.nextUrl.searchParams.get("ref")
  if (refCode) {
    response.cookies.set("minibunny_ref", refCode.toUpperCase(), {
      maxAge: 30 * 24 * 60 * 60,
      path: "/",
      sameSite: "lax",
    })
  }

  // Keep Meta's click ID from the very first request: ad in-app browsers and
  // blockers often stop the page script that would otherwise save it.
  const fbclid = request.nextUrl.searchParams.get("fbclid")
  if (fbclid && /^[\w-]{1,500}$/.test(fbclid) && !request.cookies.get("_fbc")?.value.endsWith(`.${fbclid}`)) {
    response.cookies.set("_fbc", `fb.1.${Date.now()}.${fbclid}`, { maxAge: 90 * 24 * 60 * 60, path: "/", sameSite: "lax" })
  }

  return response
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico).*)"],
}
