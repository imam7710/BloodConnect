"use client";

import Link from "next/link";
import { RespondActions } from "@/components/matches/respond-actions";
import { BloodTypeBadge } from "@/components/ui/blood-type-badge";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorBanner } from "@/components/ui/error-banner";
import { Skeleton } from "@/components/ui/skeleton";
import { UrgencyBadge } from "@/components/ui/status-badge";
import { useInvitations } from "@/lib/api/donor-matches";
import { errorMessage } from "@/lib/api/errors";
import { formatDateTime } from "@/lib/format";
import { toInvitations } from "@/lib/invitation-status";

export function PendingInvitations() {
  const { data: matches, error, isPending, refetch } = useInvitations();
  const invitations = toInvitations(matches ?? []).filter(({ status }) => status === "open");

  return (
    <section aria-labelledby="invitations-title" className="rounded-control border border-line bg-surface">
      <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
        <h2 id="invitations-title" className="text-base font-bold">
          Undangan donor
        </h2>
        <Link href="/matches" className="font-semibold underline underline-offset-4">
          Lihat semua
        </Link>
      </div>
      {isPending ? (
        <div className="grid gap-3 p-5" aria-busy="true">
          <Skeleton className="h-12" />
          <Skeleton className="h-12" />
        </div>
      ) : !matches ? (
        <div className="p-5">
          <ErrorBanner message={errorMessage(error)} onRetry={() => refetch()} />
        </div>
      ) : invitations.length === 0 ? (
        <EmptyState
          title="Belum ada undangan"
          description="Undangan masuk setelah profil pendonor lengkap, status Anda bersedia, dan ada pemohon yang mengundang."
        />
      ) : (
        <ul className="divide-y divide-line">
          {invitations.map(({ id, request }) => (
            <li key={id} className="grid gap-3 px-5 py-3">
              <Link href={`/matches?id=${id}`} className="flex items-center gap-4 underline-offset-4 hover:underline">
                <BloodTypeBadge type={request.blood_type} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">{request.hospital_name}</span>
                  <span className="block text-xs text-muted">
                    {request.city}, <span className="data">{formatDateTime(request.needed_at)}</span>
                  </span>
                </span>
                <UrgencyBadge urgency={request.urgency} />
              </Link>
              <div className="flex flex-wrap gap-3">
                <RespondActions matchId={id} hospitalName={request.hospital_name} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
