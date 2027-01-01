export async function cmsApi<T>(
  path: string,
  options: RequestInit = {},
  csrf = "",
): Promise<T> {
  const headers = new Headers(options.headers);
  if (options.body && !(options.body instanceof FormData))
    headers.set("Content-Type", "application/json");
  if (csrf) headers.set("x-csrf-token", csrf);
  const response = await fetch("/api/v1/" + path, {
    ...options,
    headers,
    cache: "no-store",
  });
  const data = await response.json().catch(() => null);
  if (!response.ok)
    throw Error(
      response.status === 401
        ? "Your session expired. Please sign in again."
        : Array.isArray(data?.message)
          ? data.message.join(", ")
          : data?.message ||
            "Could not complete this request. Please try again.",
    );
  return data;
}
export type CollectionRecord = {
  id: string;
  slug: string;
  status: "DRAFT" | "PUBLISHED";
  category: string;
  image: string;
  name?: string;
  overview?: string;
  url?: string;
  technologies?: string[];
  title?: string;
  excerpt?: string;
  content?: string;
  shortDescription?: string;
  fullDescription?: string;
  tags?: string[];
  createdAt?: string;
  publishedAt?: string;
};
export type PageResult<T> = {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
};
export type MediaAsset = {
  id: string;
  url: string;
  size: number;
  createdAt: string;
  key: string;
};
