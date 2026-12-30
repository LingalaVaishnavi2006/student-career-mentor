import Link from "next/link";
import { BrandLogo } from "@/components/ui/BrandLogo";

export function LandingFooter() {
  return (
    <footer className="border-t border-slate-200 bg-slate-900 text-slate-300">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-4">
          <div className="md:col-span-2">
            <BrandLogo href="/" variant="light" />
            <p className="mt-4 max-w-md text-sm leading-relaxed text-slate-400">
              Helping university students turn ambitious internship and placement
              goals into structured daily progress with roadmaps, focused study
              planning, and hands-on skill tracking.
            </p>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-white">
              Platform
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <a href="#features" className="transition hover:text-white">
                  Features
                </a>
              </li>
              <li>
                <a href="#how-it-works" className="transition hover:text-white">
                  How It Works
                </a>
              </li>
              <li>
                <a href="#about" className="transition hover:text-white">
                  About
                </a>
              </li>
              <li>
                <Link href="/dashboard" className="transition hover:text-white">
                  Interactive Demo Dashboard
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-white">
              Account &amp; Workspace
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link href="/login" className="transition hover:text-white">
                  Login
                </Link>
              </li>
              <li>
                <Link href="/signup" className="transition hover:text-white">
                  Sign Up
                </Link>
              </li>
              <li>
                <Link
                  href="/dashboard/planner"
                  className="transition hover:text-white"
                >
                  Daily Study Planner
                </Link>
              </li>
              <li>
                <Link
                  href="/dashboard/roadmap"
                  className="transition hover:text-white"
                >
                  Career Roadmap
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-slate-800 pt-6 text-xs text-slate-400">
          <p>
            © 2026 Student Career Mentor. Phase 1 Frontend UI Preview.
          </p>
          <p>Built with Next.js, TypeScript, and Tailwind CSS.</p>
        </div>
      </div>
    </footer>
  );
}
