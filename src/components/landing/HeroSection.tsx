import Link from "next/link";
import {
  ArrowRight,
  CalendarCheck,
  CheckCircle2,
  Compass,
  Sparkles,
  TrendingUp,
} from "lucide-react";

export function HeroSection() {
  return (
    <section
      id="home"
      className="relative overflow-hidden bg-gradient-to-b from-white via-indigo-50/40 to-slate-50 py-16 sm:py-24"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 right-0 h-80 w-80 rounded-full bg-indigo-100/70 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 left-0 h-72 w-72 rounded-full bg-slate-200/60 blur-3xl"
      />

      <div className="relative mx-auto grid max-w-7xl grid-cols-1 items-center gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
        <div className="lg:col-span-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-indigo-50/90 px-3.5 py-1.5 text-xs font-semibold text-indigo-700">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            Built for Internships, Placements &amp; Focused Study
          </div>

          <h1 className="mt-6 text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl lg:text-[3.25rem] lg:leading-[1.12]">
            Turn Your Career Goals Into Daily Achievements.
          </h1>

          <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg">
            An AI-powered platform that helps students organise their learning,
            improve technical skills and prepare for internships and placements.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3.5">
            <Link
              href="/onboarding"
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:-translate-y-0.5 hover:bg-indigo-700 hover:shadow-md"
            >
              Get Started
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <a
              href="#features"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-6 py-3.5 text-sm font-semibold text-slate-800 shadow-xs transition hover:border-indigo-300 hover:bg-indigo-50/50"
            >
              Explore Features
            </a>
          </div>

          <div className="mt-9 grid grid-cols-3 gap-4 border-t border-slate-200/80 pt-6 sm:max-w-lg">
            <div>
              <p className="text-lg font-bold text-slate-900 sm:text-xl">
                Daily Plans
              </p>
              <p className="text-xs text-slate-500">Time-blocked focus tasks</p>
            </div>
            <div>
              <p className="text-lg font-bold text-slate-900 sm:text-xl">
                8-Stage Path
              </p>
              <p className="text-xs text-slate-500">Internship roadmap</p>
            </div>
            <div>
              <p className="text-lg font-bold text-slate-900 sm:text-xl">
                Live Progress
              </p>
              <p className="text-xs text-slate-500">Real activity insights</p>
            </div>
          </div>
        </div>

        {/* Illustrative SaaS Workspace Preview Card */}
        <div className="lg:col-span-6">
          <div className="rounded-3xl border border-slate-200/90 bg-white p-5 shadow-xl shadow-slate-900/5 sm:p-6">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-900 text-white">
                  <Compass className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-sm font-bold text-slate-900">
                    Student Workspace Preview
                  </p>
                  <p className="text-xs text-slate-500">
                    Software Internship Study Flow
                  </p>
                </div>
              </div>
              <span className="rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700">
                Interactive
              </span>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="rounded-2xl border border-slate-100 bg-slate-50/80 p-4">
                <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                  <span>Daily Study Budget</span>
                  <CalendarCheck
                    className="h-4 w-4 text-indigo-600"
                    aria-hidden="true"
                  />
                </div>
                <p className="mt-2 text-2xl font-bold text-slate-900">
                  15m – 2h+
                </p>
                <p className="mt-1 text-xs font-medium text-emerald-700">
                  Tailored to your goal &amp; language
                </p>
              </div>

              <div className="rounded-2xl border border-slate-100 bg-slate-50/80 p-4">
                <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                  <span>Internship Roadmap</span>
                  <TrendingUp
                    className="h-4 w-4 text-indigo-600"
                    aria-hidden="true"
                  />
                </div>
                <p className="mt-2 text-2xl font-bold text-slate-900">
                  8 Stages
                </p>
                <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-200">
                  <div className="h-full w-3/5 rounded-full bg-indigo-600" />
                </div>
              </div>
            </div>

            <div className="mt-4 rounded-2xl border border-slate-100 bg-white p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Example 60-Min Study Session
              </p>
              <ul className="mt-3 space-y-2.5">
                {[
                  {
                    label: "Revise previous concepts",
                    time: "10m",
                    done: true,
                  },
                  {
                    label: "Learn a new concept",
                    time: "15m",
                    done: true,
                  },
                  {
                    label: "Solve coding problems",
                    time: "25m",
                    done: false,
                  },
                  {
                    label: "Review mistakes",
                    time: "10m",
                    done: false,
                  },
                ].map((item) => (
                  <li
                    key={item.label}
                    className="flex items-center justify-between gap-3 rounded-xl bg-slate-50 px-3 py-2.5 text-sm"
                  >
                    <span className="flex items-center gap-2.5 font-medium text-slate-800">
                      <CheckCircle2
                        className={`h-4 w-4 shrink-0 ${
                          item.done ? "text-emerald-600" : "text-slate-300"
                        }`}
                        aria-hidden="true"
                      />
                      <span
                        className={item.done ? "text-slate-400 line-through" : ""}
                      >
                        {item.label}
                      </span>
                    </span>
                    <span className="shrink-0 rounded-md bg-white px-2 py-0.5 text-xs font-semibold text-slate-600 ring-1 ring-slate-200">
                      {item.time}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
