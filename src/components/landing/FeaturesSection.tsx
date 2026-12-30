import {
  BarChart3,
  CalendarClock,
  Code2,
  Map,
  ArrowUpRight,
} from "lucide-react";
import Link from "next/link";

const FEATURES = [
  {
    title: "Personalised AI Study Planner",
    description:
      "Organise daily tasks around your class schedule and available study hours so every session moves you closer to placement readiness.",
    icon: CalendarClock,
    href: "/dashboard/planner",
    tag: "Daily Focus",
  },
  {
    title: "Career Roadmap",
    description:
      "Follow structured stage-by-stage learning paths tailored for Software Engineering, Data & AI, and technical internship tracks.",
    icon: Map,
    href: "/dashboard/roadmap",
    tag: "Guided Path",
  },
  {
    title: "Coding Practice",
    description:
      "Sharpen algorithmic problem solving and core computer science concepts with topic quizzes and curated coding challenges.",
    icon: Code2,
    href: "/dashboard/practice",
    tag: "Skill Mastery",
  },
  {
    title: "Progress Tracking",
    description:
      "Monitor weekly study consistency, quiz accuracy, and upcoming milestones in one clean analytics workspace.",
    icon: BarChart3,
    href: "/dashboard/analytics",
    tag: "Insights",
  },
];

export function FeaturesSection() {
  return (
    <section id="features" className="bg-white py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <span className="text-xs font-bold uppercase tracking-widest text-indigo-600">
            Platform Capabilities
          </span>
          <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            Everything you need to stay placement-ready
          </h2>
          <p className="mt-3 text-base text-slate-600">
            Replace scattered spreadsheets and bookmark folders with one
            structured student career workspace.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map((feature) => {
            const Icon = feature.icon;
            return (
              <Link
                key={feature.title}
                href={feature.href}
                className="group flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-slate-50/50 p-6 shadow-xs transition-all duration-200 hover:-translate-y-1 hover:border-indigo-200 hover:bg-white hover:shadow-lg"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-xs transition group-hover:bg-slate-900">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
                      {feature.tag}
                    </span>
                  </div>
                  <h3 className="mt-5 text-lg font-bold text-slate-900 group-hover:text-indigo-700">
                    {feature.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">
                    {feature.description}
                  </p>
                </div>

                <div className="mt-6 inline-flex items-center gap-1 text-xs font-semibold text-indigo-600">
                  Preview module
                  <ArrowUpRight
                    className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                    aria-hidden="true"
                  />
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
