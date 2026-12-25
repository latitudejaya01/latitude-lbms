import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

// Menyegarkan sesi auth pada setiap request & melindungi rute aplikasi.
export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  // Jika environment belum diisi, jangan crash — lewati (biar halaman tampil & beri pesan).
  if (!url || !anon) return response;

  const supabase = createServerClient(
    url,
    anon,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet: { name: string; value: string; options?: any }[]) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          );
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  let user = null;
  try {
    const { data } = await supabase.auth.getUser();
    user = data.user;
  } catch {
    // Koneksi Supabase bermasalah — jangan crash; perlakukan sebagai belum login.
    user = null;
  }

  const path = request.nextUrl.pathname;
  const isAuthPage = path === "/login" || path === "/register";
  const isPublic =
    isAuthPage ||
    path === "/nonaktif" ||
    path.startsWith("/track") ||
    path.startsWith("/daftar") ||
    path.startsWith("/wo") ||
    path.startsWith("/invoice") ||
    path.startsWith("/approval") ||
    path.startsWith("/portal") ||
    path.startsWith("/katalog") ||
    path.startsWith("/feedback") ||
    path.startsWith("/api/public") ||
    path.startsWith("/_next") ||
    path === "/favicon.ico";

  // Belum login & bukan halaman publik -> ke /login
  if (!user && !isPublic) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    return NextResponse.redirect(url);
  }
  // Sudah login tapi membuka /login -> ke /dashboard
  if (user && isAuthPage) {
    const url = request.nextUrl.clone();
    url.pathname = "/dashboard";
    return NextResponse.redirect(url);
  }

  return response;
}
