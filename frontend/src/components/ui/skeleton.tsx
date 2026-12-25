export function Skeleton({ className = "" }: { className?: string }) {
  return <div aria-hidden className={`animate-pulse-slow rounded-control bg-line ${className}`} />;
}
