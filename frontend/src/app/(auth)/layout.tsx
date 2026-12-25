import Link from "next/link";
import type { ReactNode } from "react";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="border-b border-line bg-surface">
        <div className="mx-auto flex h-14 max-w-6xl items-center px-4 sm:px-6">
          <Link href="/" className="text-base font-bold tracking-tight">
            BloodConnect
          </Link>
        </div>
      </header>
      <main className="mx-auto w-full max-w-md px-4 py-10 sm:py-16">{children}</main>
    </div>
  );
}
