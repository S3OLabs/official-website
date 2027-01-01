export async function portalApi<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers);
  if (options.body && !(options.body instanceof FormData)) headers.set("Content-Type", "application/json");
  const res = await fetch("/api/v1/portal/" + path, { ...options, headers, cache: "no-store" });
  const data = await res.json().catch(() => null);
  if (!res.ok) throw Error(data?.message || "Request failed");
  return data;
}
