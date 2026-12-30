"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  Bell,
  Check,
  LogOut,
  RotateCcw,
  Shield,
  Sliders,
  Trash2,
} from "lucide-react";
import { Card, CardHeader } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { SkeletonCard } from "@/components/ui/Skeleton";
import { useMentor } from "@/context/MentorContext";
import { DEFAULT_SETTINGS } from "@/lib/storage";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import type { MentorSettings } from "@/types/mentor";

export default function SettingsPage() {
  const router = useRouter();
  const { isHydrated, isSaving, settings, updateSettings, resetAllData } =
    useMentor();
  const [signingOut, setSigningOut] = useState(false);
  const [draftOverride, setDraftOverride] = useState<MentorSettings | null>(
    null
  );
  const [savedMessage, setSavedMessage] = useState<string | null>(null);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const resetDialogRef = useRef<HTMLDialogElement | null>(null);

  const draft = draftOverride ?? settings;

  useEffect(() => {
    const dialog = resetDialogRef.current;
    if (!dialog) return;
    if (confirmResetOpen && !dialog.open) {
      dialog.showModal();
    } else if (!confirmResetOpen && dialog.open) {
      dialog.close();
    }
  }, [confirmResetOpen]);

  if (!isHydrated) {
    return <SkeletonCard rows={5} />;
  }

  function toggleSetting(
    key:
      | "studyReminders"
      | "milestoneDigest"
      | "streakAlerts"
      | "focusTimerSound"
  ) {
    setDraftOverride((prev) => {
      const current = prev ?? settings;
      return { ...current, [key]: !current[key] };
    });
  }

  async function handleSave(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    await updateSettings(draft);
    setDraftOverride(null);
    setSavedMessage("Settings saved to your Supabase account.");
    setTimeout(() => setSavedMessage(null), 3000);
  }

  async function handleRestoreDefaults() {
    setDraftOverride(null);
    await updateSettings(DEFAULT_SETTINGS);
    setSavedMessage("Preferences restored to defaults.");
    setTimeout(() => setSavedMessage(null), 3000);
  }

  async function handleConfirmResetAll() {
    await resetAllData();
    setDraftOverride(null);
    setConfirmResetOpen(false);
    setSavedMessage(
      "Cleared your study plans, roadmap progress, quiz attempts, and AI recommendations."
    );
    setTimeout(() => setSavedMessage(null), 4000);
  }

  async function handleSignOut() {
    setSigningOut(true);
    const supabase = getSupabaseBrowserClient();
    if (supabase) {
      await supabase.auth.signOut();
    }
    router.push("/login");
    router.refresh();
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      {savedMessage && (
        <div
          role="status"
          aria-live="polite"
          className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800"
        >
          <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
          {savedMessage}
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-6">
        <Card>
          <CardHeader
            title="Default Study Schedule"
            subtitle="Choose your preferred default duration when opening the Daily Study Planner."
            badge={<Sliders className="h-4 w-4 text-indigo-600" aria-hidden="true" />}
          />

          <div className="max-w-sm">
            <label
              htmlFor="settings-default-minutes"
              className="mb-1.5 block text-xs font-semibold text-slate-700"
            >
              Default Daily Study Duration
            </label>
            <select
              id="settings-default-minutes"
              value={draft.defaultDailyMinutes}
              onChange={(e) => {
                const val = Number(e.target.value);
                setDraftOverride((prev) => ({
                  ...(prev ?? settings),
                  defaultDailyMinutes: val,
                }));
              }}
              className="min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none"
            >
              <option value={15}>15 minutes</option>
              <option value={30}>30 minutes</option>
              <option value={45}>45 minutes</option>
              <option value={60}>1 hour (60 minutes)</option>
              <option value={120}>2 hours (120 minutes)</option>
            </select>
          </div>
        </Card>

        <Card>
          <CardHeader
            title="Notification &amp; Reminder Preferences"
            subtitle="Persisted in Supabase student_settings."
            badge={<Bell className="h-4 w-4 text-indigo-600" aria-hidden="true" />}
          />

          <div className="divide-y divide-slate-100">
            {[
              {
                key: "studyReminders" as const,
                title: "Daily Study Block Reminders",
                description:
                  "Show reminders for unfinished tasks in the workspace bell menu.",
              },
              {
                key: "milestoneDigest" as const,
                title: "Roadmap Milestone Updates",
                description:
                  "Highlight current and upcoming stage milestones on the dashboard.",
              },
              {
                key: "streakAlerts" as const,
                title: "Daily Completion Nudges",
                description:
                  "Remind you when scheduled daily tasks are still unfinished.",
              },
              {
                key: "focusTimerSound" as const,
                title: "Focus Completion Cue",
                description:
                  "Store preference for study timer completion alerts.",
              },
            ].map((item) => {
              const enabled = draft[item.key];
              return (
                <div
                  key={item.key}
                  className="flex items-center justify-between gap-4 py-4 first:pt-0 last:pb-0"
                >
                  <div>
                    <p className="text-sm font-semibold text-slate-900">
                      {item.title}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {item.description}
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={enabled}
                    aria-label={item.title}
                    onClick={() => toggleSetting(item.key)}
                    className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full transition-colors ${
                      enabled ? "bg-indigo-600" : "bg-slate-200"
                    }`}
                  >
                    <span
                      className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-xs transition-transform ${
                        enabled ? "translate-x-6" : "translate-x-1"
                      }`}
                    />
                  </button>
                </div>
              );
            })}
          </div>
        </Card>

        <Card>
          <CardHeader
            title="Account Data &amp; Security"
            subtitle="All student data is protected with Supabase Row Level Security (RLS) and server-side Gemini API calls."
            badge={<Badge tone="emerald">Phase 3 Connected</Badge>}
          />
          <div className="flex items-start gap-3 rounded-2xl bg-slate-50 p-4 text-xs text-slate-600">
            <Shield className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600" aria-hidden="true" />
            <p>
              Only authenticated requests with valid Supabase session cookies can
              read or mutate your profile, study plans, roadmap progress, and
              quiz history. Gemini API keys stay strictly on the server.
            </p>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                disabled={isSaving}
                onClick={() => void handleRestoreDefaults()}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-60"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Restore Default Settings
              </button>

              <button
                type="button"
                disabled={isSaving}
                onClick={() => setConfirmResetOpen(true)}
                className="inline-flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50/70 px-4 py-2.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-100 disabled:opacity-60"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                Reset Learning Progress
              </button>

              <button
                type="button"
                disabled={signingOut}
                onClick={() => void handleSignOut()}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-slate-800 disabled:opacity-60"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                {signingOut ? "Signing Out..." : "Sign Out"}
              </button>
            </div>

            <button
              type="submit"
              disabled={isSaving}
              className="rounded-xl bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700 disabled:opacity-60"
            >
              {isSaving ? "Saving..." : "Save Settings"}
            </button>
          </div>
        </Card>
      </form>

      <dialog
        ref={resetDialogRef}
        onCancel={(e) => {
          e.preventDefault();
          setConfirmResetOpen(false);
        }}
        className="m-auto w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl backdrop:bg-slate-900/50"
      >
        <h2 className="text-lg font-bold text-slate-900">
          Reset all learning progress?
        </h2>
        <p className="mt-2 text-sm text-slate-600">
          This permanently clears your study plans, roadmap completions, quiz
          attempts, saved bookmarks, and AI recommendations in Supabase. Your
          login account and profile remain intact.
        </p>
        <div className="mt-6 flex justify-end gap-3">
          <button
            type="button"
            onClick={() => setConfirmResetOpen(false)}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => void handleConfirmResetAll()}
            className="rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700"
          >
            Yes, Reset Progress
          </button>
        </div>
      </dialog>
    </div>
  );
}
