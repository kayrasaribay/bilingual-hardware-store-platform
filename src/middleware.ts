import { NextResponse, type NextRequest } from "next/server";

import { LOCALE_CODES, resolvePreferredLocale, type LocaleCode } from "@/lib/i18n/locales";
import { publicPathFor } from "@/lib/routes";

/**
 * İstek ara katmanı (şartname 7.1, 24.3, 24.7, 27.4).
 *
 * Görevleri:
 * - Güvenlik başlıkları ve temel içerik güvenliği politikası
 * - Kök adresin ziyaretçinin dil tercihine göre yönlendirilmesi
 * - Dil tercihinin çerezde saklanması
 * - Uygulama içi klasör adlarının (`/tr/catalog`) herkese açık adrese
 *   (`/tr/urunler`) kalıcı yönlendirilmesi
 *
 * Slug değişikliği yönlendirmeleri veritabanı gerektirdiği için burada değil,
 * ilgili sayfanın sunucu bileşeninde çözülür (`@/server/redirects/service`).
 */

/** Dil tercihi çerezi (şartname 7.1). */
export const LOCALE_COOKIE = "yapi_market_locale";

const LOCALE_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

/** Statik dosyalar ve API uçları ara katmandan geçmez. */
export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};

function isLocaleCode(value: string): value is LocaleCode {
  return (LOCALE_CODES as readonly string[]).includes(value);
}

/**
 * Güvenlik başlıkları (şartname 27.4).
 *
 * `script-src` nonce ve `strict-dynamic` kullanır; sayfaya enjekte edilen bir
 * betik nonce taşımadığı için çalışmaz. Harita gömme adresi panelden
 * yönetildiği ve herhangi bir sağlayıcıya ait olabildiği için `frame-src`
 * https adreslerine açıktır (şartname 15.2).
 */
function securityHeaders(nonce: string, isDevelopment: boolean): Record<string, string> {
  const scriptSrc = [
    "'self'",
    `'nonce-${nonce}'`,
    "'strict-dynamic'",
    // Geliştirmede sıcak yenileme `eval` kullanır; üretimde açılmaz.
    isDevelopment ? "'unsafe-eval'" : "",
  ]
    .filter(Boolean)
    .join(" ");

  const csp = [
    "default-src 'self'",
    `script-src ${scriptSrc}`,
    // Tailwind ve React satır içi stil yazabildiği için stilde nonce kullanılmaz.
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self' data:",
    "connect-src 'self'",
    "frame-src https:",
    "form-action 'self'",
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "object-src 'none'",
  ].join("; ");

  return {
    "Content-Security-Policy": csp,
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "Permissions-Policy": "camera=(), microphone=(), geolocation=(), payment=()",
    // Yalnızca HTTPS üzerinden sunulduğunda anlamlıdır; üretimde uygulanır.
    ...(isDevelopment
      ? {}
      : { "Strict-Transport-Security": "max-age=63072000; includeSubDomains" }),
  };
}

export function middleware(request: NextRequest): NextResponse {
  const { pathname, search } = request.nextUrl;
  const isDevelopment = process.env.NODE_ENV !== "production";
  const nonce = crypto.randomUUID().replace(/-/g, "");
  const headers = securityHeaders(nonce, isDevelopment);

  /** Yanıta ortak başlıkları ekler. */
  function withHeaders(response: NextResponse): NextResponse {
    for (const [key, value] of Object.entries(headers)) {
      response.headers.set(key, value);
    }

    return response;
  }

  // Kök adres ziyaretçinin diline yönlendirilir (şartname 7.1).
  if (pathname === "/") {
    const locale = resolvePreferredLocale(
      request.cookies.get(LOCALE_COOKIE)?.value,
      request.headers.get("accept-language"),
    );
    const response = withHeaders(
      NextResponse.redirect(new URL(`/${locale}${search}`, request.url)),
    );

    response.cookies.set(LOCALE_COOKIE, locale, {
      path: "/",
      maxAge: LOCALE_COOKIE_MAX_AGE,
      sameSite: "lax",
    });

    return response;
  }

  // Dahili klasör adları kalıcı olarak herkese açık adrese taşınır.
  const publicPath = publicPathFor(pathname);

  if (publicPath !== null) {
    return withHeaders(NextResponse.redirect(new URL(`${publicPath}${search}`, request.url), 308));
  }

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-nonce", nonce);

  // Sayfa dışı bileşenler (404, hata sayfaları) dinamik parametreyi okuyamaz;
  // isteğin dili başlıkla taşınır (şartname 32.2).
  const pathLocale = pathname.split("/")[1];

  if (pathLocale !== undefined && isLocaleCode(pathLocale)) {
    requestHeaders.set("x-locale", pathLocale);
  }

  const response = withHeaders(NextResponse.next({ request: { headers: requestHeaders } }));

  // Ziyaretçinin bulunduğu dil tercih olarak hatırlanır (şartname 7.1, 20.5).
  const visitedLocale = pathname.split("/")[1];

  if (visitedLocale !== undefined && isLocaleCode(visitedLocale)) {
    if (request.cookies.get(LOCALE_COOKIE)?.value !== visitedLocale) {
      response.cookies.set(LOCALE_COOKIE, visitedLocale, {
        path: "/",
        maxAge: LOCALE_COOKIE_MAX_AGE,
        sameSite: "lax",
      });
    }
  }

  return response;
}
