import { ADMIN_TILE_CLASS, ADMIN_VALUE_CLASS } from "../constants/admin-ui";
const numberFormat = new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 2 });
const formatNumber = value => typeof value === "number" && Number.isFinite(value) ? numberFormat.format(value) : "—";

export function StatTile({ children, className = "" }) {
  return <div className={`${ADMIN_TILE_CLASS} ${className}`}>{children}</div>;
}

export default function StatGrid({ items, formatValue = formatNumber, compact = false }) {
  return <dl className={`grid grid-cols-2 gap-2 ${compact ? "md:grid-cols-5" : "sm:grid-cols-4"}`}>
    {items.map(([label, value]) => <StatTile key={label} className="flex items-center justify-between gap-3">
      <dt className="text-xs leading-snug text-gray-600 dark:text-gray-400">{label}</dt>
      <dd className={`shrink-0 ${ADMIN_VALUE_CLASS} ${compact ? "text-sm" : "text-lg"}`}>{formatValue(value)}</dd>
    </StatTile>)}
  </dl>;
}
