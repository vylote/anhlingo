import { ADMIN_TILE_CLASS, ADMIN_VALUE_CLASS } from "../constants/admin-ui";
const numberFormat = new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 2 });
const formatNumber = value => typeof value === "number" && Number.isFinite(value) ? numberFormat.format(value) : "—";

export function StatTile({ children, className = "" }) {
  return <div className={`${ADMIN_TILE_CLASS} ${className}`}>{children}</div>;
}

export default function StatGrid({ items, formatValue = formatNumber, compact = false, variant = "default" }) {
  if (variant === "summary") return <dl className="admin-summary-cards">
    {items.map(([label, value, icon, caption]) => <div key={label} className="admin-summary-card">
      {icon && <div className="admin-summary-icon" aria-hidden="true">{icon}</div>}
      <div><dt>{label}</dt><dd>{formatValue(value)}</dd>{caption && <p>{caption}</p>}</div>
    </div>)}
  </dl>;
  return <dl className={`admin-stat-grid grid grid-cols-2 gap-2 ${compact ? "md:grid-cols-5" : "sm:grid-cols-4"}`}>
    {items.map(([label, value]) => <StatTile key={label} className="flex flex-col items-start justify-center gap-2">
      <dt className="text-xs leading-snug text-gray-600 dark:text-gray-400">{label}</dt>
      <dd className={`shrink-0 ${ADMIN_VALUE_CLASS} ${compact ? "text-sm" : "text-lg"}`}>{formatValue(value)}</dd>
    </StatTile>)}
  </dl>;
}
