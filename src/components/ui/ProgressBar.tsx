interface ProgressBarProps {
  value: number;
  label?: string;
  showValue?: boolean;
  tone?: "indigo" | "navy" | "emerald";
  size?: "sm" | "md";
}

export function ProgressBar({
  value,
  label,
  showValue = true,
  tone = "indigo",
  size = "md",
}: ProgressBarProps) {
  const clamped = Math.max(0, Math.min(100, Math.round(value)));

  const barColors = {
    indigo: "bg-indigo-600",
    navy: "bg-slate-900",
    emerald: "bg-emerald-600",
  };

  const trackHeight = size === "sm" ? "h-2" : "h-2.5";

  return (
    <div className="w-full">
      {(label || showValue) && (
        <div className="mb-1.5 flex items-center justify-between gap-2 text-xs font-medium">
          {label ? (
            <span className="text-slate-600">{label}</span>
          ) : (
            <span />
          )}
          {showValue && (
            <span className="tabular-nums font-semibold text-slate-900">
              {clamped}%
            </span>
          )}
        </div>
      )}
      <div
        role="progressbar"
        aria-valuenow={clamped}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={label ?? "Progress"}
        className={`w-full overflow-hidden rounded-full bg-slate-100 ${trackHeight}`}
      >
        <div
          className={`${trackHeight} rounded-full ${barColors[tone]} transition-all duration-300`}
          style={{ width: `${clamped}%` }}
        />
      </div>
    </div>
  );
}
