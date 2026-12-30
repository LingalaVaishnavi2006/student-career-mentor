"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Sparkles } from "lucide-react";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { ProfileSetupForm } from "@/components/profile/ProfileSetupForm";
import { useMentor } from "@/context/MentorContext";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import type { StudentProfile } from "@/types/mentor";

export default function OnboardingPage() {
  const router = useRouter();
  const { isHydrated, profile, settings, saveProfile, updateSettings } =
    useMentor();
  const [checkingAuth, setCheckingAuth] = useState(true);

  useEffect(() => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      router.replace("/login?setup=required");
      return;
    }
    supabase.auth.getUser().then(({ data }) => {
      if (!data.user) {
        router.replace("/login?redirectTo=/onboarding");
      } else {
        setCheckingAuth(false);
      }
    });
  }, [router]);

  async function handleCompleteOnboarding(
    nextProfile: StudentProfile,
    availableStudyMinutes?: number
  ) {
    await saveProfile(nextProfile);
    if (
      typeof availableStudyMinutes === "number" &&
      availableStudyMinutes !== settings.defaultDailyMinutes
    ) {
      await updateSettings({
        ...settings,
        defaultDailyMinutes: availableStudyMinutes,
      });
    }
    router.push("/dashboard");
    router.refresh();
  }

  return (
    <div className="flex min-h-dvh flex-col bg-slate-50">
      <header className="border-b border-slate-200/80 bg-white px-4 py-4 sm:px-8">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4">
          <BrandLogo href="/" />
          <Link
            href="/dashboard"
            className="text-sm font-medium text-slate-600 transition hover:text-indigo-600"
          >
            Go to Dashboard →
          </Link>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col justify-center px-4 py-10 sm:px-6">
        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xl shadow-slate-900/5 sm:p-9">
          <div className="mb-6">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              Student Onboarding Setup
            </span>
            <h1 className="mt-3 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Personalize your Student Career Mentor
            </h1>
            <p className="mt-1.5 text-sm text-slate-600">
              Tell us about your academic background, preferred language, and
              career goals so Gemini AI and your roadmap adapt to you. Saved
              securely to your Supabase account.
            </p>
          </div>

          {checkingAuth || !isHydrated ? (
            <div className="h-64 animate-pulse rounded-2xl bg-slate-100" />
          ) : (
            <ProfileSetupForm
              key={profile?.updatedAt ?? "new-onboarding"}
              initialProfile={profile}
              initialDailyMinutes={settings.defaultDailyMinutes}
              mode="onboarding"
              onSave={handleCompleteOnboarding}
            />
          )}
        </div>
      </main>
    </div>
  );
}
