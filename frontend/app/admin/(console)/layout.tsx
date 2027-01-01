import AdminConsole from "@/components/dashboard/AdminConsole";
export default function ConsoleLayout({ children }: { children: React.ReactNode }) {
  return <AdminConsole>{children}</AdminConsole>;
}
