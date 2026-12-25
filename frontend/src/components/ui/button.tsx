import { Slot } from "radix-ui";
import type { ComponentProps } from "react";

const VARIANTS = {
  primary: "bg-crimson text-surface hover:bg-crimson-hover",
  secondary: "border border-line bg-surface text-ink hover:bg-neutral-tint",
  quiet: "text-ink hover:bg-neutral-tint",
};

type ButtonProps = ComponentProps<"button"> & {
  variant?: keyof typeof VARIANTS;
  asChild?: boolean;
};

export function Button({ variant = "primary", asChild = false, className = "", ...props }: ButtonProps) {
  const Component = asChild ? Slot.Root : "button";

  return (
    <Component
      {...(asChild ? {} : { type: "button" as const })}
      className={`inline-flex h-10 items-center justify-center gap-2 rounded-control px-4 text-sm font-semibold whitespace-nowrap transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${VARIANTS[variant]} ${className}`}
      {...props}
    />
  );
}
