import type { ComponentProps } from "react";

export const controlClass =
  "h-10 w-full rounded-control border border-line bg-surface px-3 text-base text-ink placeholder:text-muted aria-invalid:border-warning disabled:bg-neutral-tint disabled:text-muted sm:text-sm";

export function Input({ className = "", ...props }: ComponentProps<"input">) {
  return <input className={`${controlClass} ${className}`} {...props} />;
}
