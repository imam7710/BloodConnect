"use client";

import { BloodTypeBadge } from "@/components/ui/blood-type-badge";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorBanner } from "@/components/ui/error-banner";
import { Skeleton } from "@/components/ui/skeleton";
import { UrgencyBadge } from "@/components/ui/status-badge";
import { useInvitations } from "@/lib/api/donor-matches";
import { errorMessage } from "@/lib/api/errors";
import { formatDateTime } from "@/lib/format";

export function PendingInvitations() {
  const { data: matches, error, isPending, refetch } = useInvitations();
  const invitations = (matches ?? []).flatMap((match) =>
    match.status === "invited" && match.blood_request?.status === "pending"
      ? [{ id: match.id, request: match.blood_request }]
      : [],
  );

  return (
    <section aria-labelledby="invitations-title" className="rounded-control border border-line bg-surface">
      <h2 id="invitations-title" className="border-b border-line px-5 py-4 text-base font-bold">
        Undangan donor
      </h2>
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
            <li key={id} className="flex items-center gap-4 px-5 py-3">
              <BloodTypeBadge type={request.blood_type} />
              <span className="min-w-0 flex-1">
                <span className="block truncate font-semibold">{request.hospital_name}</span>
                <span className="block text-xs text-muted">
                  {request.city}, <span className="data">{formatDateTime(request.needed_at)}</span>
                </span>
              </span>
              <UrgencyBadge urgency={request.urgency} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
