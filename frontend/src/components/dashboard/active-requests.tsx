"use client";

import Link from "next/link";
import { BloodTypeBadge } from "@/components/ui/blood-type-badge";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorBanner } from "@/components/ui/error-banner";
import { Skeleton } from "@/components/ui/skeleton";
import { UrgencyBadge } from "@/components/ui/status-badge";
import { useBloodRequests } from "@/lib/api/blood-requests";
import { errorMessage } from "@/lib/api/errors";
import { formatDateTime } from "@/lib/format";

const MAX_ROWS = 5;

export function ActiveRequests() {
  const { data: requests, error, isPending, refetch } = useBloodRequests();
  const active = (requests ?? [])
    .filter((request) => request.status === "pending")
    .sort((a, b) => a.needed_at.localeCompare(b.needed_at));

  return (
    <section aria-labelledby="active-requests-title" className="rounded-control border border-line bg-surface">
      <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
        <h2 id="active-requests-title" className="text-base font-bold">
          Permintaan aktif
        </h2>
        <Link href="/requests" className="font-semibold underline underline-offset-4">
          Lihat semua
        </Link>
      </div>
      {isPending ? (
        <div className="grid gap-3 p-5" aria-busy="true">
          <Skeleton className="h-12" />
          <Skeleton className="h-12" />
        </div>
      ) : !requests ? (
        <div className="p-5">
          <ErrorBanner message={errorMessage(error)} onRetry={() => refetch()} />
        </div>
      ) : active.length === 0 ? (
        <EmptyState
          title="Tidak ada permintaan aktif"
          description="Permintaan darah yang Anda buat dan belum selesai akan tampil di sini."
        />
      ) : (
        <ul className="divide-y divide-line">
          {active.slice(0, MAX_ROWS).map((request) => (
            <li key={request.id}>
              <Link href={`/requests/${request.id}`} className="flex items-center gap-4 px-5 py-3 hover:bg-canvas">
                <BloodTypeBadge type={request.blood_type} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">{request.hospital_name}</span>
                  <span className="data block text-xs text-muted">{formatDateTime(request.needed_at)}</span>
                </span>
                <UrgencyBadge urgency={request.urgency} />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
