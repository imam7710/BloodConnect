export function BloodTypeBadge({ type }: { type: string }) {
  return (
    <span className="data inline-flex h-6 min-w-9 items-center justify-center rounded-control border border-crimson px-1.5 text-sm font-semibold text-crimson">
      {type.toUpperCase()}
    </span>
  );
}
