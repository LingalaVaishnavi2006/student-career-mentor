"use client";

import Link from "next/link";
import {
  Calendar,
  Clock,
  Code2,
  GraduationCap,
  Sparkles,
  Target,
} from "lucide-react";
import { Card, CardHeader } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { SkeletonCard } from "@/components/ui/Skeleton";
import { ProfileSetupForm } from "@/components/profile/ProfileSetupForm";
import { useMentor } from "@/context/MentorContext";
import type { StudentProfile } from "@/types/mentor";

export default function StudentProfilePage() {
  const { isHydrated, profile, settings, saveProfile, updateSettings } =
    useMentor();

  if (!isHydrated) {
    return <SkeletonCard rows={6} />;
  }

  async function handleSaveProfileAndStudyTime(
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
  }

  const displayName = profile?.fullName || "New Student";
  const initials = displayName
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((n) => n[0]?.toUpperCase())
    .join("");

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Live Profile Summary Card */}
      <Card className="lg:col-span-4 lg:self-start">
        <div className="flex flex-col items-center text-center">
          <div className="flex h-20 w-20 items-center justify-center rounded-3xl bg-gradient-to-br from-slate-900 to-indigo-600 text-2xl font-bold text-white shadow-md">
            {initials || "ST"}
          </div>
          <h2 className="mt-4 text-xl font-bold text-slate-900">
            {displayName}
          </h2>
          <p className="mt-0.5 text-sm text-slate-600">
            {profile?.collegeName || "College not set yet"}
          </p>
          <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500">
            <GraduationCap className="h-3.5 w-3.5" aria-hidden="true" />
            {profile?.academicYear || "Academic year pending"}
          </p>
          <div className="mt-3 flex flex-wrap justify-center gap-2">
            <Badge tone="indigo">
              {profile?.skillLevel || "Skill level unset"}
            </Badge>
            <Badge tone="navy">
              {profile?.preferredLanguage || "Language unset"}
            </Badge>
          </div>
        </div>

        <div className="mt-6 space-y-2.5 rounded-2xl bg-slate-50 p-4 text-xs">
          <p className="flex items-center gap-2 font-semibold text-slate-800">
            <Target className="h-4 w-4 shrink-0 text-indigo-600" aria-hidden="true" />
            <span>Goal: {profile?.careerGoal || "Not configured"}</span>
          </p>
          <p className="flex items-center gap-2 text-slate-600">
            <Calendar className="h-4 w-4 shrink-0 text-indigo-600" aria-hidden="true" />
            <span>Timeline: {profile?.targetTimeline || "Not configured"}</span>
          </p>
          <p className="flex items-center gap-2 text-slate-600">
            <Code2 className="h-4 w-4 shrink-0 text-indigo-600" aria-hidden="true" />
            <span>Language: {profile?.preferredLanguage || "Not configured"}</span>
          </p>
          <p className="flex items-center gap-2 text-slate-600">
            <Clock className="h-4 w-4 shrink-0 text-indigo-600" aria-hidden="true" />
            <span>Default Study Time: {settings.defaultDailyMinutes} min / day</span>
          </p>
        </div>

        <div className="mt-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Focus Skills ({profile?.skillsToImprove.length ?? 0})
          </p>
          {profile && profile.skillsToImprove.length > 0 ? (
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {profile.skillsToImprove.map((skill) => (
                <Badge key={skill} tone="indigo">
                  {skill}
                </Badge>
              ))}
            </div>
          ) : (
            <p className="mt-2 text-xs text-slate-500">
              Select focus skills on the right to tailor your daily study plan.
            </p>
          )}
        </div>

        <div className="mt-6 border-t border-slate-100 pt-4 text-center">
          <Link
            href="/onboarding"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:text-indigo-700"
          >
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            Open Guided Onboarding Wizard →
          </Link>
        </div>
      </Card>

      {/* Editable Form */}
      <Card className="lg:col-span-8">
        <CardHeader
          title="Student Profile &amp; Preferences"
          subtitle="All changes are saved securely in Supabase and immediately personalize your Gemini AI Study Planner."
          badge={
            <Badge tone={profile?.onboardingCompleted ? "emerald" : "amber"}>
              {profile?.onboardingCompleted
                ? "Synced to Supabase"
                : "Setup Incomplete"}
            </Badge>
          }
        />

        <ProfileSetupForm
          key={`${profile?.updatedAt ?? "empty"}-${settings.defaultDailyMinutes}`}
          initialProfile={profile}
          initialDailyMinutes={settings.defaultDailyMinutes}
          mode="edit"
          onSave={handleSaveProfileAndStudyTime}
        />
      </Card>
    </div>
  );
}
