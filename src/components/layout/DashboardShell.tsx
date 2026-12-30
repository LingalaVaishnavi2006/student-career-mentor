"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  BarChart3,
  BookOpen,
  CalendarCheck,
  Code2,
  LayoutDashboard,
  LogOut,
  Map,
  Menu,
  Settings,
  User,
  X,
  Bell,
} from "lucide-react";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { DemoBanner } from "@/components/ui/DemoBanner";
import { useMentor } from "@/context/MentorContext";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

interface NavItem {
  label: string;
  href: string;
  icon: typeof LayoutDashboard;
}

const SIDEBAR_ITEMS: NavItem[] = [
  { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  {
    label: "Daily Study Planner",
    href: "/dashboard/planner",
    icon: CalendarCheck,
  },
  { label: "Career Roadmap", href: "/dashboard/roadmap", icon: Map },
  {
    label: "Learning Resources",
    href: "/dashboard/resources",
    icon: BookOpen,
  },
  { label: "Quiz & Practice", href: "/dashboard/practice", icon: Code2 },
  {
    label: "Progress Analytics",
    href: "/dashboard/analytics",
    icon: BarChart3,
  },
  { label: "Profile", href: "/dashboard/profile", icon: User },
  { label: "Settings", href: "/dashboard/settings", icon: Settings },
];

const ROUTE_TITLES: Record<string, string> = {
  "/dashboard": "Dashboard Overview",
  "/dashboard/planner": "Daily Study Planner",
  "/dashboard/roadmap": "Career Roadmap",
  "/dashboard/resources": "Learning Resources",
  "/dashboard/practice": "Quiz & Practice",
  "/dashboard/analytics": "Progress Analytics",
  "/dashboard/profile": "Student Profile",
  "/dashboard/settings": "Settings",
};

export function DashboardShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { isHydrated, profile, dailyPlan, summary } = useMentor();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [logoutOpen, setLogoutOpen] = useState(false);
  const [notificationNote, setNotificationNote] = useState(false);
  const logoutDialogRef = useRef<HTMLDialogElement | null>(null);

  const pageTitle = ROUTE_TITLES[pathname] ?? "Student Workspace";

  const studentName = isHydrated && profile?.fullName ? profile.fullName : "New Student";
  const careerGoal =
    isHydrated && profile?.careerGoal
      ? profile.careerGoal
      : "Complete Onboarding";
  const initials = studentName
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((n) => n[0]?.toUpperCase())
    .join("");

  const unfinishedTasks = dailyPlan
    ? dailyPlan.tasks.filter((t) => !t.completed)
    : [];

  useEffect(() => {
    const dialog = logoutDialogRef.current;
    if (!dialog) return;
    if (logoutOpen && !dialog.open) {
      dialog.showModal();
    } else if (!logoutOpen && dialog.open) {
      dialog.close();
    }
  }, [logoutOpen]);

  async function handleConfirmLogout() {
    const supabase = getSupabaseBrowserClient();
    if (supabase) {
      await supabase.auth.signOut();
    }
    setLogoutOpen(false);
    setMobileOpen(false);
    router.push("/login");
    router.refresh();
  }

  const sidebarContent = (
    <div className="flex h-full flex-col bg-slate-900 text-slate-200">
      <div className="flex items-center justify-between border-b border-slate-800 px-5 py-4">
        <BrandLogo href="/" variant="light" />
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          aria-label="Close sidebar"
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-800 hover:text-white lg:hidden"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>

      <div className="px-4 pt-5 pb-2">
        <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
          Workspace Navigation
        </p>
      </div>

      <nav
        aria-label="Dashboard sidebar navigation"
        className="dashboard-scroll flex-1 space-y-1 overflow-y-auto px-3 pb-4"
      >
        {SIDEBAR_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              aria-current={active ? "page" : undefined}
              className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all ${
                active
                  ? "bg-indigo-600 text-white shadow-sm"
                  : "text-slate-300 hover:bg-slate-800/80 hover:text-white"
              }`}
            >
              <Icon
                className={`h-4 w-4 shrink-0 ${
                  active ? "text-white" : "text-slate-400"
                }`}
                aria-hidden="true"
              />
              <span className="truncate">{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-slate-800 p-3">
        <Link
          href={profile?.onboardingCompleted ? "/dashboard/profile" : "/onboarding"}
          onClick={() => setMobileOpen(false)}
          className="mb-3 block rounded-xl bg-slate-800/70 p-3 transition hover:bg-slate-800"
        >
          <p className="truncate text-xs font-semibold text-white">
            {studentName}
          </p>
          <p className="truncate text-[11px] text-slate-400">{careerGoal}</p>
        </Link>

        <button
          type="button"
          onClick={() => setLogoutOpen(true)}
          className="flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-rose-300 transition hover:bg-rose-500/15 hover:text-rose-200"
        >
          <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Logout</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-dvh bg-slate-50">
      {/* Desktop persistent sidebar */}
      <aside className="hidden lg:sticky lg:top-0 lg:block lg:h-dvh lg:w-68 lg:shrink-0">
        {sidebarContent}
      </aside>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            onClick={() => setMobileOpen(false)}
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs"
            aria-hidden="true"
          />
          <aside className="relative z-10 h-dvh w-72 max-w-[85vw] shadow-2xl">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 px-4 py-3 backdrop-blur-md sm:px-6 lg:px-8">
          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                aria-label="Open navigation sidebar"
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-50 lg:hidden"
              >
                <Menu className="h-5 w-5" aria-hidden="true" />
              </button>
              <div className="min-w-0">
                <h1 className="truncate text-lg font-bold tracking-tight text-slate-900 sm:text-xl">
                  {pageTitle}
                </h1>
                <p className="hidden text-xs text-slate-500 sm:block">
                  Student Career Mentor • {careerGoal}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setNotificationNote((prev) => !prev)}
                  aria-label="View study progress notifications"
                  aria-expanded={notificationNote}
                  className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 hover:text-indigo-600"
                >
                  <Bell className="h-4 w-4" aria-hidden="true" />
                  {unfinishedTasks.length > 0 && (
                    <span className="absolute right-2.5 top-2.5 h-2 w-2 rounded-full bg-indigo-600" />
                  )}
                </button>
                {notificationNote && (
                  <div className="absolute right-0 mt-2 w-72 rounded-2xl border border-slate-200 bg-white p-4 shadow-xl">
                    <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
                      Workspace Status
                    </p>
                    <ul className="mt-2 space-y-2 text-xs text-slate-600">
                      <li className="rounded-lg bg-slate-50 p-2">
                        {unfinishedTasks.length > 0
                          ? `${unfinishedTasks.length} unfinished task(s) remaining in today's plan (${summary.remainingStudyMinutesToday} min).`
                          : dailyPlan
                          ? "All planned tasks for today are completed!"
                          : "No daily study plan generated yet today."}
                      </li>
                      <li className="rounded-lg bg-slate-50 p-2">
                        Roadmap progress: {summary.completedRoadmapTopics} of{" "}
                        {summary.totalRoadmapTopics} topics completed (
                        {summary.roadmapCompletionPct}%).
                      </li>
                    </ul>
                  </div>
                )}
              </div>

              <Link
                href={
                  profile?.onboardingCompleted
                    ? "/dashboard/profile"
                    : "/onboarding"
                }
                className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 transition hover:border-indigo-200 hover:bg-indigo-50/40"
              >
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-600 text-xs font-bold text-white">
                  {initials || "ST"}
                </span>
                <span className="hidden text-left sm:block">
                  <span className="block text-xs font-semibold text-slate-900">
                    {studentName}
                  </span>
                  <span className="block text-[10px] text-slate-500">
                    {profile?.onboardingCompleted
                      ? profile.preferredLanguage
                      : "Setup Profile"}
                  </span>
                </span>
              </Link>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 space-y-6 px-4 py-6 sm:px-6 lg:px-8">
          <DemoBanner />
          {children}
        </main>
      </div>

      {/* Native accessible Logout confirmation modal */}
      <dialog
        ref={logoutDialogRef}
        onCancel={(e) => {
          e.preventDefault();
          setLogoutOpen(false);
        }}
        className="m-auto w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl backdrop:bg-slate-900/50"
      >
        <h2 className="text-lg font-bold text-slate-900">
          Sign out of your account?
        </h2>
        <p className="mt-2 text-sm text-slate-600">
          Your profile, daily study plans, roadmap progress, and quiz attempts
          remain safely saved in Supabase.
        </p>
        <div className="mt-6 flex justify-end gap-3">
          <button
            type="button"
            onClick={() => setLogoutOpen(false)}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            Stay Here
          </button>
          <button
            type="button"
            onClick={handleConfirmLogout}
            className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-800"
          >
            Logout
          </button>
        </div>
      </dialog>
    </div>
  );
}
