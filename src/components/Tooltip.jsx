export default function Tooltip({ label, children, className = '' }) {
  return (
    <span className={`group relative inline-flex ${className}`}>
      {children}
      <span
        className="tooltip glass absolute -top-10 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-[var(--radius-panel)]
                   px-2.5 py-1.5 text-xs font-medium text-[var(--color-ink-0)] shadow-none z-20"
        role="tooltip"
      >
        {label}
      </span>
    </span>
  );
}
