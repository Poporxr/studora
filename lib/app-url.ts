export function getPublicAppBaseUrl() {
  const configuredUrl =
    process.env.APP_BASE_URL ?? process.env.NEXT_PUBLIC_APP_URL ?? (process.env.NODE_ENV === "production" ? "https://studora.com.ng" : "http://localhost:3000");

  try {
    const url = new URL(configuredUrl);

    if (url.hostname === "localhost" || url.hostname === "127.0.0.1") {
      url.protocol = "http:";
    }

    return url.origin;
  } catch {
    return (process.env.NODE_ENV === "production" ? "https://studora.com.ng" : "http://localhost:3000");
  }
}
