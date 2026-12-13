import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { LoginScreen } from "@/components/auth/login-screen";
import { verifySession } from "@/lib/api/server";

export const metadata: Metadata = {
  title: "Sign in",
  description: "Unlock the ApplyFlow workspace.",
};

export default async function LoginPage() {
  if (await verifySession()) {
    redirect("/dashboard");
  }
  return <LoginScreen />;
}
