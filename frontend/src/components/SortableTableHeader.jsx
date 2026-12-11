import { ArrowDown, ArrowDownUp, ArrowUp } from "lucide-react";
export default function SortableTableHeader({
  label,
  active,
  order,
  onSort,
  className = ""
}) {
  const nextOrder = active && order === "asc" ? "desc" : "asc";
  function _resolveValue() {
    if (active) {
      if (order === "asc") {
        return ArrowUp;
      }
      return ArrowDown;
    }
    return ArrowDownUp;
  }
  const Icon = _resolveValue();
  function _resolveValue2() {
    if (active) {
      if (order === "asc") {
        return "ascending";
      }
      return "descending";
    }
    return undefined;
  }
  return <th scope="col" aria-sort={_resolveValue2()} className={`text-center ${className}`}>
      <button type="button" onClick={() => onSort(nextOrder)} aria-label={`Sắp xếp ${label} ${nextOrder === "asc" ? "tăng dần" : "giảm dần"}`} className="inline-flex items-center gap-1 whitespace-nowrap rounded hover:text-violet-700 focus-visible:outline-2 focus-visible:outline-violet-600 dark:hover:text-violet-300">
        {label}
        <Icon aria-hidden="true" size={13} className={active ? "text-violet-700 dark:text-violet-300" : "opacity-60"} />
      </button>
    </th>;
}
