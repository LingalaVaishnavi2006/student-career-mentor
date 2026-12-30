import { ClipboardList, Compass, LineChart, Target } from "lucide-react";

const STEPS = [
  {
    step: "01",
    title: "Set Your Target Role & Study Hours",
    description:
      "Choose your career track, graduation timeline, and realistic daily availability so plans fit around university classes.",
    icon: Target,
  },
  {
    step: "02",
    title: "Follow a Structured Roadmap",
    description:
      "Break complex internship prep into clear stages covering DSA, core CS subjects, projects, and interview storytelling.",
    icon: Compass,
  },
  {
    step: "03",
    title: "Execute Daily Focus Sessions",
    description:
      "Work through prioritised study blocks, curated resources, and interactive topic quizzes without decision fatigue.",
    icon: ClipboardList,
  },
  {
    step: "04",
    title: "Track Readiness & Milestones",
    description:
      "Review weekly consistency charts and skill readiness benchmarks to walk into interviews with confidence.",
    icon: LineChart,
  },
];

export function HowItWorksSection() {
  return (
    <section
      id="how-it-works"
      className="border-y border-slate-200/80 bg-slate-50 py-20"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <span className="text-xs font-bold uppercase tracking-widest text-indigo-600">
            How It Works
          </span>
          <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            From overwhelming syllabus to clear daily execution
          </h2>
          <p className="mt-3 text-base text-slate-600">
            A repeatable four-step workflow designed specifically for busy
            undergraduates and placement candidates.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.step}
                className="relative rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs transition hover:border-indigo-200 hover:shadow-md"
              >
                <div className="flex items-center justify-between">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-900 text-white">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <span className="font-mono text-sm font-bold text-indigo-600">
                    STEP {item.step}
                  </span>
                </div>
                <h3 className="mt-5 text-base font-bold text-slate-900">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  {item.description}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
