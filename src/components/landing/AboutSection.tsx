import Link from "next/link";
import { ArrowRight, Award, BookOpenCheck, ShieldCheck } from "lucide-react";

export function AboutSection() {
  return (
    <section id="about" className="bg-white py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 items-center gap-10 rounded-3xl border border-slate-200 bg-gradient-to-br from-slate-900 via-slate-900 to-indigo-950 p-8 text-white shadow-lg sm:p-12 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <span className="inline-flex items-center rounded-full bg-indigo-500/20 px-3 py-1 text-xs font-semibold text-indigo-200 ring-1 ring-indigo-400/30">
              About Student Career Mentor
            </span>
            <h2 className="mt-4 text-3xl font-bold tracking-tight text-white sm:text-4xl">
              Designed to bridge campus learning and industry expectations
            </h2>
            <p className="mt-4 text-base leading-relaxed text-slate-300">
              Many students know what roles they want, yet struggle to connect
              daily study time with real interview readiness. Student Career
              Mentor brings study planning, career roadmaps, practice quizzes,
              and analytics into a calm, distraction-free workspace.
            </p>
            <div className="mt-7 flex flex-wrap gap-4">
              <Link
                href="/signup"
                className="inline-flex items-center gap-2 rounded-xl bg-indigo-500 px-5 py-3 text-sm font-semibold text-white transition hover:bg-indigo-400"
              >
                Create Free Demo Account
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-800/70 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-800"
              >
                Explore Live Dashboard
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 lg:col-span-5 lg:grid-cols-1">
            {[
              {
                icon: BookOpenCheck,
                title: "Curriculum-Aligned",
                desc: "Balances university coursework with placement prep.",
              },
              {
                icon: Award,
                title: "Milestone-Driven",
                desc: "Clear outcomes for projects, DSA, and core CS.",
              },
              {
                icon: ShieldCheck,
                title: "Phase 1 UI Ready",
                desc: "Clean modular interface ready for Phase 2 AI & data.",
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="flex items-start gap-3.5 rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur-xs"
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-500/20 text-indigo-300">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div>
                    <h3 className="text-sm font-semibold text-white">
                      {item.title}
                    </h3>
                    <p className="mt-0.5 text-xs text-slate-300">{item.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
