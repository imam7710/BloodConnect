"use client";

import { ErrorBanner } from "@/components/ui/error-banner";

export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="mx-auto max-w-xl px-4 py-24">
      <ErrorBanner message="Halaman ini gagal dimuat." onRetry={reset} />
    </main>
  );
}
