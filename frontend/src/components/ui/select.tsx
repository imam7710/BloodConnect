import { ChevronDown } from "lucide-react";
import type { ComponentProps } from "react";
import { controlClass } from "./input";

/** A native select, so phones show their own picker. */
export function Select({ className = "", ...props }: ComponentProps<"select">) {
  return (
    <div className="relative">
      <select className={`${controlClass} appearance-none pr-8 ${className}`} {...props} />
      <ChevronDown
        aria-hidden
        size={16}
        strokeWidth={1.5}
        className="pointer-events-none absolute top-1/2 right-2.5 -translate-y-1/2 text-muted"
      />
    </div>
  );
}
