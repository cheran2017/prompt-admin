import { redirect } from "next/navigation";

import { AdminShell } from "@/components/AdminShell";
import { isAuthenticated } from "@/lib/auth";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  if (!(await isAuthenticated())) {
    redirect("/");
  }

  return <AdminShell>{children}</AdminShell>;
}
