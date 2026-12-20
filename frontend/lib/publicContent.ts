import "server-only";
export class PublicContentError extends Error { constructor(public status: number) { super("Website content is temporarily unavailable."); } }
export async function publicContent<T>(path: string): Promise<T> {
  const response = await fetch(
    (process.env.API_INTERNAL_URL || "http://localhost:4000") +
      "/api/v1/content/" +
      path,
    { cache: "no-store" },
  );
  if (!response.ok) throw new PublicContentError(response.status);
  return response.json();
}
