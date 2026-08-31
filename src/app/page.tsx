import { redirect } from "next/navigation";

import { LoginForm } from "@/components/LoginForm";
import { isAuthenticated } from "@/lib/auth";

export default async function HomePage() {
  if (await isAuthenticated()) {
    redirect("/dashboard");
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[radial-gradient(circle_at_top,#1c1917_0%,#09090b_55%)] px-4">
      <LoginForm />
    </div>
  );
}
