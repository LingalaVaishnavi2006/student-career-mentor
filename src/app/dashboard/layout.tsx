import { Suspense, type ReactNode } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { DashboardSkeletonGrid } from "@/components/ui/Skeleton";
import { getAuthenticatedServerContext } from "@/lib/supabase/server";

async function AuthenticatedDashboard({ children }: { children: ReactNode }) {
  // Auth validation depends on the incoming session and the current time.
  // Keep it out of the prerendered shell when Cache Components are enabled.
  await connection();
  const { user, configured } = await getAuthenticatedServerContext();

  if (!configured) {
    redirect("/login?setup=required");
  }

  if (!user) {
    redirect("/login?redirectTo=/dashboard");
  }

  return <DashboardShell>{children}</DashboardShell>;
}

export default function DashboardLayout({
  children,
}: LayoutProps<"/dashboard">) {
  return (
    <Suspense
      fallback={
        <div className="min-h-dvh bg-slate-50 p-6 sm:p-8">
          <div className="mx-auto max-w-7xl">
            <DashboardSkeletonGrid />
          </div>
        </div>
      }
    >
      <AuthenticatedDashboard>{children}</AuthenticatedDashboard>
    </Suspense>
  );
}
