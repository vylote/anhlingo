export default function DailyActivitySummary({ days }) {
  const maximum = Math.max(1, ...days.flatMap(day => [day.lessons, day.exams]));
  return <div className="max-h-64 overflow-auto rounded-lg border border-data-divider">
    <table className="w-full text-xs tabular-nums">
      <caption className="sr-only">Bài học và bài thi theo ngày UTC</caption>
      <thead className="sticky top-0 bg-study-sidebar text-gray-600 dark:bg-gray-800 dark:text-gray-300"><tr><th scope="col" className="p-2 font-medium">Ngày</th><th scope="col" className="p-2 font-medium">Bài học</th><th scope="col" className="p-2 font-medium">Bài thi</th></tr></thead>
      <tbody className="divide-y divide-data-divider">{days.map(day => <tr key={day.date}>
        <th scope="row" className="whitespace-nowrap px-2 py-1.5 text-left font-normal text-gray-600 dark:text-gray-400">{day.date.slice(8)}/{day.date.slice(5, 7)}</th>
        {[day.lessons, day.exams].map((value, index) => <td key={index} className="w-2/5 border-l border-data-divider px-2 py-1.5"><div className="flex items-center gap-2"><span className="w-5 shrink-0">{value}</span><span aria-hidden="true" className="h-1.5 flex-1 overflow-hidden rounded-full bg-study-muted dark:bg-gray-700"><span style={{ width: `${value / maximum * 100}%` }} className={`block h-full rounded-full ${index === 0 ? "bg-admin-accent-500" : "bg-admin-accent-400/60"}`} /></span></div></td>)}
      </tr>)}</tbody>
    </table>
  </div>;
}
