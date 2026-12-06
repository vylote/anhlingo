export default function SearchIcon({ className }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="10" cy="10" r="6" fill="currentColor" fillOpacity="0.3" />
      <circle cx="10" cy="10" r="6" stroke="currentColor" strokeWidth="2.5" />
      <path d="m14.5 14.5 5 5" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}
