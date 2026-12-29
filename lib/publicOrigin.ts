/**
 * Resolves the true public HTTPS origin behind reverse proxies like Render,
 * Vercel, Railway, or ngrok (avoids internal container hosts like localhost:10000).
 */
export function getPublicOrigin(request: Request): string {
  const envOrigin =
    process.env.NEXT_PUBLIC_APP_URL ||
    process.env.APP_URL ||
    process.env.RENDER_EXTERNAL_URL;

  if (envOrigin && /^https?:\/\//i.test(envOrigin.trim())) {
    return envOrigin.trim().replace(/\/+$/, "");
  }

  const forwardedHost = request.headers
    .get("x-forwarded-host")
    ?.split(",")[0]
    ?.trim();
  const forwardedProto =
    request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim() || "https";

  if (forwardedHost) {
    return `${forwardedProto}://${forwardedHost}`;
  }

  const host = request.headers.get("host")?.trim();
  if (host && !host.startsWith("localhost:10000") && !host.startsWith("127.0.0.1:10000")) {
    const proto = host.startsWith("localhost") || host.startsWith("127.0.0.1") ? "http" : "https";
    return `${proto}://${host}`;
  }

  const url = new URL(request.url);
  return `${url.protocol}//${url.host}`;
}
