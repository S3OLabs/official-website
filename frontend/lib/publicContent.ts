import "server-only";
export async function publicContent<T>(path: string): Promise<T> {
  const response = await fetch(
    (process.env.API_INTERNAL_URL || "http://localhost:4000") +
      "/api/v1/content/" +
      path,
    { cache: "no-store" },
  );
  if (!response.ok) throw Error("Website content is temporarily unavailable.");
  return response.json();
}
