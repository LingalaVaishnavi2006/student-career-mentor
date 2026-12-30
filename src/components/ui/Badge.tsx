import type { ReactNode } from "react";

type BadgeTone = "indigo" | "navy" | "emerald" | "amber" | "slate" | "rose";

const TONE_CLASSES: Record<BadgeTone, string> = {
  indigo: "bg-indigo-50 text-indigo-700 ring-indigo-200/80",
  navy: "bg-slate-900 text-white ring-slate-900",
  emerald: "bg-emerald-50 text-emerald-700 ring-emerald-200/80",
  amber: "bg-amber-50 text-amber-800 ring-amber-200/80",
  slate: "bg-slate-100 text-slate-700 ring-slate-200/80",
  rose: "bg-rose-50 text-rose-700 ring-rose-200/80",
};

interface BadgeProps {
  children: ReactNode;
  tone?: BadgeTone;
  className?: string;
}

export function Badge({
  children,
  tone = "slate",
  className = "",
}: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${TONE_CLASSES[tone]} ${className}`}
    >
      {children}
    </span>
  );
}
