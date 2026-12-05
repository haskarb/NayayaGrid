export function EstimatedBadge() {
  return (
    <span
      className="inline-flex items-center rounded-full border border-amber-300 bg-amber-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-amber-950"
      title="Modelled from state totals, not NJDG-recorded"
    >
      Estimated
    </span>
  );
}

export function EstimatedNote({ className = "" }: { className?: string }) {
  return (
    <div className={`flex flex-wrap items-center gap-1.5 text-[11px] text-amber-900 ${className}`}>
      <EstimatedBadge />
      <span>Modelled from state totals, not NJDG-recorded.</span>
    </div>
  );
}
