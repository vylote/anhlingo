const RADIUS = 22;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
const percentFormat = new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 1 });

export default function CircularProgress({ value = 0, label = "Tiến độ" }) {
  const numericValue = Number(value);
  const percent = Number.isFinite(numericValue) ? Math.min(100, Math.max(0, numericValue)) : 0;
  return <div role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent} className="relative h-14 w-14 shrink-0">
    <svg aria-hidden="true" viewBox="0 0 56 56" className="h-full w-full -rotate-90">
      <circle cx="28" cy="28" r={RADIUS} fill="none" strokeWidth="4" className="stroke-study-border dark:stroke-gray-700" />
      <circle cx="28" cy="28" r={RADIUS} fill="none" strokeWidth="4" strokeLinecap="round" strokeDasharray={CIRCUMFERENCE} strokeDashoffset={CIRCUMFERENCE * (1 - percent / 100)} className="stroke-emerald-600 transition-[stroke-dashoffset] duration-300 motion-reduce:transition-none dark:stroke-emerald-400" />
    </svg>
    <span aria-hidden="true" className="absolute inset-0 flex items-center justify-center text-[11px] font-bold tabular-nums text-gray-900 dark:text-gray-100">{percentFormat.format(percent)}%</span>
  </div>;
}
