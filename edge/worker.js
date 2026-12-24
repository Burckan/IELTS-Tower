// tower.burckandereli.com: passes the game on from GitHub Pages, with its own caching and headers.
// sw.js asks for files with the start of their SHA-256 sum (?1a2b3c4d5e6f) and refuses a file that does not match.
const ORIGIN_BASE = "https://burckan.github.io/IELTS-Tower";

const STRIP_HEADERS = [
  "x-github-request-id",
  "x-fastly-request-id",
  "x-served-by",
  "x-cache",
  "x-cache-hits",
  "x-timer",
  "via",
  "x-proxy-cache",
  "x-origin-cache",
  "x-xss-protection",
];

function classifyPath(pathname) {
  if (pathname === "/favicon.ico") {
    return {
      targetPath: "/icons/favicon-32.png",
      kind: "icon",
    };
  }
  if (pathname === "/" || pathname === "/index.html") {
    return {
      targetPath: "/index.html",
      kind: "html",
    };
  }
  if (pathname === "/sw.js") {
    return {
      targetPath: "/sw.js",
      kind: "sw",
    };
  }
  if (pathname === "/manifest.webmanifest") {
    return {
      targetPath: "/manifest.webmanifest",
      kind: "manifest",
    };
  }
  if (pathname.startsWith("/voice/") && pathname.endsWith(".mp3")) {
    return {
      targetPath: pathname,
      kind: "voice",
    };
  }
  if (pathname.startsWith("/icons/") || pathname.startsWith("/screenshots/")) {
    return {
      targetPath: pathname,
      kind: "asset",
    };
  }
  return {
    targetPath: pathname,
    kind: "other",
  };
}

function getCacheConfig(kind, sum) {
  // An old icon or page kept here under a new sum would hold up the update, so these are always checked again.
  // no-transform: Cloudflare adds nothing to the page the app saves, so it matches its sum. It also switches compression
  // off, so a player opening the page does not get this header: 213 KB instead of 756 KB, and Web Analytics counts the visit.
  if (sum && kind !== "voice") {
    return {
      cf: { cacheTtl: 0 },
      cacheControl: "public, max-age=0, must-revalidate" + (kind === "html" ? ", no-transform" : ""),
    };
  }
  switch (kind) {
    // A recording can be replaced under the same name, so it is kept for a day, not longer. With its sum only ten minutes:
    // while GitHub is still publishing, an old recording can arrive under the new sum, and the app refuses it until it goes.
    case "voice":
    case "icon":
    case "asset": {
      const seconds = sum ? 600 : 86400;
      return {
        cf: {
          cacheEverything: true,
          cacheTtlByStatus: { "200-299": seconds, "404": 60 },
        },
        cacheControl: `public, max-age=${seconds}`,
      };
    }
    case "html":
    case "sw":
    case "manifest":
    default:
      return {
        cf: {
          cacheTtl: 0,
        },
        cacheControl: "public, max-age=0, must-revalidate",
      };
  }
}

export default {
  async fetch(request) {
    if (request.method !== "GET" && request.method !== "HEAD") {
      return new Response("Method Not Allowed", {
        status: 405,
        headers: {
          Allow: "GET, HEAD",
          "X-Content-Type-Options": "nosniff",
        },
      });
    }

    const rawPathMatch = request.url.match(/^https?:\/\/[^/?#]+([^?#]*)/i);
    const rawPath = rawPathMatch ? rawPathMatch[1] : "";
    if (/(?:\.\.|%2e%2e|%252e%252e|%5c|\\)/i.test(rawPath)) {
      return new Response("Bad Request", { status: 400 });
    }

    const url = new URL(request.url);
    // The offline copy of the game works only over https.
    if (url.protocol === "http:") {
      url.protocol = "https:";
      return new Response(null, { status: 301, headers: { Location: url.href } });
    }
    let decodedPath;
    try {
      decodedPath = decodeURIComponent(url.pathname);
    } catch {
      return new Response("Bad Request", { status: 400 });
    }

    if (
      url.pathname.includes("..") ||
      decodedPath.includes("..") ||
      decodedPath.includes("\\")
    ) {
      return new Response("Bad Request", { status: 400 });
    }

    const { targetPath, kind } = classifyPath(url.pathname);
    const sum = /^\?[0-9a-f]{8,12}$/.test(url.search) ? url.search : "";
    const upstreamUrl = `${ORIGIN_BASE}${targetPath}${sum}`;
    const { cf, cacheControl } = getCacheConfig(kind, sum);

    const upstreamHeaders = new Headers();
    for (const h of ["range", "if-none-match", "if-modified-since", "accept"]) {
      const val = request.headers.get(h);
      if (val) upstreamHeaders.set(h, val);
    }

    let upstreamResponse;
    try {
      upstreamResponse = await fetch(upstreamUrl, {
        method: request.method,
        headers: upstreamHeaders,
        redirect: "manual",
        cf,
      });
    } catch (err) {
      console.error(
        JSON.stringify({
          event: "upstream_fetch_failed",
          path: url.pathname,
          kind,
          error: err instanceof Error ? err.message : String(err),
        })
      );
      return new Response("Upstream temporarily unavailable", {
        status: 502,
        headers: {
          "Content-Type": "text/plain; charset=utf-8",
          "Cache-Control": "no-store",
        },
      });
    }

    const headers = new Headers(upstreamResponse.headers);
    for (const h of STRIP_HEADERS) {
      headers.delete(h);
    }

    if (upstreamResponse.status >= 300 && upstreamResponse.status < 400) {
      const location = headers.get("location");
      if (location && location.startsWith(ORIGIN_BASE)) {
        headers.set("location", `${url.origin}${location.slice(ORIGIN_BASE.length) || "/"}`);
      }
    }

    if (
      upstreamResponse.status === 200 ||
      upstreamResponse.status === 206 ||
      upstreamResponse.status === 304
    ) {
      headers.set("Cache-Control", cacheControl);
    } else if (upstreamResponse.status >= 400) {
      headers.set("Cache-Control", "public, max-age=60");
      console.warn(
        JSON.stringify({
          event: "upstream_non_ok",
          path: url.pathname,
          kind,
          status: upstreamResponse.status,
        })
      );
    }

    if (kind === "sw") {
      headers.set("Service-Worker-Allowed", "/");
      headers.set("Content-Type", "application/javascript; charset=utf-8");
    } else if (kind === "manifest") {
      headers.set("Content-Type", "application/manifest+json; charset=utf-8");
    } else if (kind === "voice") {
      if (!headers.has("Accept-Ranges")) {
        headers.set("Accept-Ranges", "bytes");
      }
    }

    headers.set("X-Content-Type-Options", "nosniff");
    headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
    headers.set("X-Frame-Options", "SAMEORIGIN");
    headers.set("Strict-Transport-Security", "max-age=31536000; includeSubDomains");

    return new Response(request.method === "HEAD" ? null : upstreamResponse.body, {
      status: upstreamResponse.status,
      statusText: upstreamResponse.statusText,
      headers,
    });
  },
};
