import type { ReactNode } from "react";

type FieldProps = {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  children: ReactNode;
};

/** Pair it with `{...describe(id, error)}` on the control, so screen readers announce the note. */
export function Field({ id, label, hint, error, children }: FieldProps) {
  return (
    <div className="grid gap-1.5">
      <label htmlFor={id} className="text-sm font-semibold">
        {label}
      </label>
      {children}
      <p id={`${id}-note`} className={error ? "text-warning" : "text-muted"} hidden={!error && !hint}>
        {error ?? hint}
      </p>
    </div>
  );
}

export function describe(id: string, error?: string) {
  return { id, "aria-describedby": `${id}-note`, "aria-invalid": error ? true : undefined };
}
