import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { DashboardShell } from "@/components/layout/dashboard-shell";
import { SESSION_COOKIE } from "@/lib/constants";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const cookieStore = await cookies();

  if (!cookieStore.get(SESSION_COOKIE)) {
    redirect("/login");
  }

  return <DashboardShell>{children}</DashboardShell>;
}
