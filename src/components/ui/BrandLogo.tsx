import Link from "next/link";
import { GraduationCap } from "lucide-react";

interface BrandLogoProps {
  href?: string;
  variant?: "light" | "dark";
  compact?: boolean;
}

export function BrandLogo({
  href = "/",
  variant = "dark",
  compact = false,
}: BrandLogoProps) {
  const isLightText = variant === "light";

  return (
    <Link
      href={href}
      className="inline-flex items-center gap-2.5 rounded-xl focus-visible:outline-2 focus-visible:outline-indigo-600"
    >
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-slate-900 via-indigo-900 to-indigo-600 text-white shadow-sm">
        <GraduationCap className="h-5 w-5" aria-hidden="true" />
      </span>
      {!compact && (
        <span className="flex flex-col leading-tight">
          <span
            className={`text-base font-bold tracking-tight ${
              isLightText ? "text-white" : "text-slate-900"
            }`}
          >
            Student Career Mentor
          </span>
          <span
            className={`text-[11px] font-medium ${
              isLightText ? "text-indigo-200" : "text-indigo-600"
            }`}
          >
            Career &amp; Study Copilot
          </span>
        </span>
      )}
    </Link>
  );
}
