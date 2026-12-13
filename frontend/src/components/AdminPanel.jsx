import { useId } from "react";

export default function AdminPanel({ title, id, action, children }) {
  const generatedId = useId();
  const headingId = id || generatedId;
  return <section aria-labelledby={headingId} className="admin-panel">
    <div className="admin-panel-header">
      <h2 id={headingId}>{title}</h2>
      {action}
    </div>
    <div className="admin-panel-body">{children}</div>
  </section>;
}
