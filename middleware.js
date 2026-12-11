// =====================================================================
// Game Book Hub – защита на книга-игра (Vercel Routing Middleware)
//
// Сложи този файл в КОРЕНА на всеки проект с книга (до package.json)
// и добави в него зависимостите:  npm i jose @vercel/functions
//
// Env променливи във Vercel проекта на книгата:
//   BOOK_SLUG          – slug-ът от таблицата books (напр. scischool)
//   HUB_URL            – адресът на хъба, напр. https://game-book-hub.vercel.app
//   BOOK_TOKEN_SECRET  – същата стойност като в Supabase secrets
//   GBH_GUARD_DISABLED – (по желание) "true" за Preview deployments
//   BOOK_PUBLIC_URL    – (когато книгата се отваря като път на хъба) публичният ѝ адрес,
//                        напр. https://game-book-hub.vercel.app/theledger – тогава пренасочванията
//                        и бисквитката са под този път, а не на служебния домейн на книгата
//
// Как работи:
//   1. Хъбът праща потребителя към  https://книга/?gbh_token=<JWT, 2 мин>
//   2. Тук проверяваме подписа и поставяме HttpOnly бисквитка gbh_session
//      (валидна докато е валиден абонаментът/пробният период, макс. 12 ч.)
//   3. Всяка следваща заявка се пуска само с валидна бисквитка.
//   4. Без бисквитка → пренасочване към хъба (/play/<slug>), който проверява
//      абонамента и връща потребителя обратно с нов токен.
// =====================================================================

import { jwtVerify, SignJWT } from "jose";
import { next } from "@vercel/functions";

export const config = {
    // Пускаме иконите/манифеста свободно (нужни за "Add to Home Screen")
    matcher:
        "/((?!favicon\\.ico|favicon\\.svg|robots\\.txt|icons/|manifest\\.json|manifest\\.webmanifest|sw\\.js).*)",
};

const COOKIE = "gbh_session";
const ISSUER = "game-book-hub";

function getCookie(request, name) {
    const header = request.headers.get("cookie") || "";
    for (const part of header.split(";")) {
        const [k, ...v] = part.trim().split("=");
        if (k === name) return decodeURIComponent(v.join("="));
    }
    return null;
}

function isPageRequest(request) {
    const accept = request.headers.get("accept") || "";
    return request.method === "GET" && accept.includes("text/html");
}

export default async function middleware(request) {
    if (process.env.GBH_GUARD_DISABLED === "true") return next();

    const slug = process.env.BOOK_SLUG;
    const hub = (process.env.HUB_URL || "").replace(/\/+$/, "");
    const rawSecret = process.env.BOOK_TOKEN_SECRET;
    if (!slug || !hub || !rawSecret) {
        return new Response(
            "Book guard is not configured (BOOK_SLUG / HUB_URL / BOOK_TOKEN_SECRET).",
            {
                status: 500,
            },
        );
    }
    const secret = new TextEncoder().encode(rawSecret);
    const url = new URL(request.url);
    // книгата под път на хъба (rewrite): тук пристига вече без префикса (/theledger/x → /x)
    const pub = (process.env.BOOK_PUBLIC_URL || "").replace(/\/+$/, "");
    const cookiePath = pub ? new URL(pub).pathname || "/" : "/";
    const publicUrl = (u) =>
        pub ? `${pub}${u.pathname}${u.search}` : u.toString();

    // 1) Идваме от хъба с краткотраен токен
    const handoff = url.searchParams.get("gbh_token");
    if (handoff) {
        url.searchParams.delete("gbh_token");
        try {
            const { payload } = await jwtVerify(handoff, secret, {
                issuer: ISSUER,
                audience: slug,
                algorithms: ["HS256"],
            });
            if (payload.typ !== "handoff") throw new Error("wrong token type");

            const now = Math.floor(Date.now() / 1000);
            const exp = Math.max(now + 60, Number(payload.sx) || now + 3600);

            const session = await new SignJWT({ typ: "session" })
                .setProtectedHeader({ alg: "HS256" })
                .setSubject(String(payload.sub))
                .setAudience(slug)
                .setIssuer(ISSUER)
                .setIssuedAt(now)
                .setExpirationTime(exp)
                .sign(secret);

            return new Response(null, {
                status: 302,
                headers: {
                    Location: publicUrl(url),
                    // под пътя на книгата – иначе трите книги на един домейн си презаписват бисквитката
                    "Set-Cookie": `${COOKIE}=${session}; Path=${cookiePath}; Max-Age=${exp - now}; HttpOnly; Secure; SameSite=Lax`,
                    "Cache-Control": "no-store",
                },
            });
        } catch (e) {
            // Невалиден/изтекъл токен – обратно в библиотеката (без цикъл).
            // Причината се вижда във Vercel → проекта на книгата → Logs, търси „[book-guard]“.
            const code = e?.code || "";
            const why =
                code === "ERR_JWS_SIGNATURE_VERIFICATION_FAILED"
                    ? "secret mismatch – BOOK_TOKEN_SECRET differs from the one in Supabase secrets"
                    : code === "ERR_JWT_CLAIM_VALIDATION_FAILED" &&
                        e?.claim === "aud"
                      ? `wrong BOOK_SLUG – this book is "${slug}", the hub signed the token for another slug`
                      : code === "ERR_JWT_EXPIRED"
                        ? "token expired – more than 2 minutes between the hub and the book"
                        : `${code || e?.name || "error"}: ${e?.message || e}`;
            console.warn(`[book-guard] gbh_token rejected (${slug}): ${why}`);
            return Response.redirect(
                `${hub}/library?error=book_access&book=${encodeURIComponent(slug)}`,
                302,
            );
        }
    }

    // 2) Вече има сесия
    const cookie = getCookie(request, COOKIE);
    if (cookie) {
        try {
            const { payload } = await jwtVerify(cookie, secret, {
                issuer: ISSUER,
                audience: slug,
                algorithms: ["HS256"],
            });
            if (payload.typ === "session") return next();
        } catch {
            /* изтекла – продължаваме надолу */
        }
    }

    // 3) Няма достъп
    if (isPageRequest(request)) {
        const back = url.pathname + url.search;
        const target = new URL(`${hub}/play/${encodeURIComponent(slug)}`);
        if (back && back !== "/") target.searchParams.set("path", back);
        return Response.redirect(target.toString(), 302);
    }
    return new Response("Unauthorized", { status: 401 });
}
