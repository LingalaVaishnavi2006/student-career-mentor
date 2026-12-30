"use client";

import Link from "next/link";
import { AlertCircle, ArrowUpFromLine, Check, Database, Sparkles, X } from "lucide-react";
import { useState } from "react";
import { useMentor } from "@/context/MentorContext";

export function DemoBanner() {
  const {
    isHydrated,
    profile,
    error,
    clearError,
    hasLegacyLocalData,
    migrateLegacyLocalData,
    isSaving,
  } = useMentor();
  const [dismissed, setDismissed] = useState(false);
  const [migrationMessage, setMigrationMessage] = useState<string | null>(null);

  if (!isHydrated) return null;

  async function handleMigrate() {
    const result = await migrateLegacyLocalData();
    setMigrationMessage(result.message);
    setTimeout(() => setMigrationMessage(null), 5000);
  }

  return (
    <div className="space-y-2.5">
      {error && (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs text-rose-800 sm:text-sm"
        >
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" aria-hidden="true" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={clearError}
            aria-label="Dismiss error"
            className="rounded-lg p-1 text-rose-600 hover:bg-rose-100"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      )}

      {migrationMessage && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-800 sm:text-sm"
        >
          <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{migrationMessage}</span>
        </div>
      )}

      {hasLegacyLocalData && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-950 sm:text-sm"
        >
          <div className="flex items-center gap-2.5">
            <ArrowUpFromLine className="h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
            <p>
              <span className="font-semibold">
                Found existing local progress from Phase 2:
              </span>{" "}
              Safely import your local profile, study plan, and roadmap into
              your Supabase account without overwriting existing cloud data.
            </p>
          </div>
          <button
            type="button"
            disabled={isSaving}
            onClick={handleMigrate}
            className="rounded-lg bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-slate-800 disabled:opacity-60"
          >
            {isSaving ? "Migrating..." : "Import Local Progress"}
          </button>
        </div>
      )}

      {!dismissed && !profile?.onboardingCompleted && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-indigo-200 bg-indigo-50/90 px-4 py-3 text-xs text-slate-700 sm:text-sm"
        >
          <div className="flex items-center gap-2.5">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-indigo-600 text-white">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
            <p>
              <span className="font-semibold text-slate-900">
                Complete your student onboarding:
              </span>{" "}
              Set your career goal, preferred language, and focus skills to
              unlock Gemini AI study plans and recommendations.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href="/onboarding"
              className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-indigo-700"
            >
              Start Setup →
            </Link>
            <button
              type="button"
              onClick={() => setDismissed(true)}
              aria-label="Dismiss onboarding reminder"
              className="inline-flex items-center rounded-lg p-1.5 text-slate-500 transition hover:bg-indigo-100 hover:text-slate-900"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      {!dismissed && profile?.onboardingCompleted && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs text-slate-600 shadow-2xs"
        >
          <div className="flex items-center gap-2">
            <Database className="h-3.5 w-3.5 shrink-0 text-indigo-600" aria-hidden="true" />
            <p>
              <span className="font-semibold text-slate-800">
                Synced with Supabase &amp; Gemini AI:
              </span>{" "}
              Your profile, study plans, roadmap progress, and quiz history are
              stored securely in PostgreSQL.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setDismissed(true)}
            aria-label="Dismiss sync notice"
            className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
            Dismiss
          </button>
        </div>
      )}
    </div>
  );
}
