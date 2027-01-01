import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { adminFontCss } from "@/lib/adminFonts";
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const jar = await cookies();
  const response = await fetch(
    (process.env.API_INTERNAL_URL || "http://localhost:4000") + "/api/v1/auth/me",
    { headers: { cookie: jar.toString() }, cache: "no-store" },
  );
  if (!response.ok) redirect("/login");
  const user = await response.json();
  if (!user.roles.includes("SUPER_ADMIN")) redirect("/");
  return <><style dangerouslySetInnerHTML={{ __html: adminFontCss }} />{children}</>;
}
