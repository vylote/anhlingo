export default function SiteFooter({ children, className = "" }) {
  return (
    <footer className={`shrink-0 border-t border-study-border px-3 py-2 text-center text-gray-600 dark:border-gray-800 dark:text-gray-400 ${className}`}>
      {children}
      <p className="text-xs leading-relaxed">© {new Date().getFullYear()} Anhlingo</p>
    </footer>
  );
}
