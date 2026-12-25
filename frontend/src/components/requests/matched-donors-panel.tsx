"use client";

import { BloodTypeBadge } from "@/components/ui/blood-type-badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorBanner } from "@/components/ui/error-banner";
import { Skeleton } from "@/components/ui/skeleton";
import { MatchStatusBadge } from "@/components/ui/status-badge";
import { useInviteDonor, useMatchedDonors } from "@/lib/api/blood-requests";
import { errorMessage } from "@/lib/api/errors";
import type { BloodRequest } from "@/lib/api/types";
import { formatDistance } from "@/lib/format";
import { requestProgress, type DonorRow } from "@/lib/request-progress";

export function MatchedDonorsPanel({ request }: { request: BloodRequest }) {
  const isOpen = request.status === "pending";
  const donors = useMatchedDonors(request.id, isOpen);
  const invite = useInviteDonor(request.id);
  const { rows, acceptedCount, isFilled } = requestProgress(request, donors.data);

  return (
    <section aria-labelledby="donors-title" className="rounded-control border border-line bg-surface">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-b border-line px-5 py-4">
        <h2 id="donors-title" className="text-base font-bold">
          Pendonor yang cocok
        </h2>
        <p className="text-muted">
          <span className="data font-semibold text-ink">
            {acceptedCount}/{request.quantity}
          </span>{" "}
          menerima
        </p>
      </div>

      {donors.error ? (
        <div className="px-5 pt-5">
          <ErrorBanner
            message={`Pencarian pendonor gagal. ${errorMessage(donors.error)}`}
            onRetry={() => donors.refetch()}
          />
        </div>
      ) : null}
      {invite.error ? (
        <div className="px-5 pt-5">
          <ErrorBanner
            message={errorMessage(invite.error, { 400: "Pendonor ini sudah menjawab undangan sebelumnya." })}
          />
        </div>
      ) : null}
      {isOpen && isFilled ? (
        <p className="border-b border-line bg-success-tint px-5 py-3">
          Jumlah pendonor sudah cukup. Anda tidak perlu mengundang lagi.
        </p>
      ) : null}

      {donors.isLoading ? (
        <div className="grid gap-3 p-5" aria-busy="true">
          <Skeleton className="h-10" />
          <Skeleton className="h-10" />
          <Skeleton className="h-10" />
        </div>
      ) : rows.length > 0 ? (
        <ul className="divide-y divide-line">
          {rows.map((row, index) => (
            <DonorItem
              key={row.match.id}
              row={row}
              number={index + 1}
              request={request}
              showAvailability={isOpen && donors.data !== undefined}
              inviting={invite.isPending && invite.variables === row.match.donor_id}
              disabled={invite.isPending}
              onInvite={() => invite.mutate(row.match.donor_id)}
            />
          ))}
        </ul>
      ) : donors.error ? (
        <div className="h-5" />
      ) : (
        <EmptyState
          title="Belum ada pendonor yang cocok"
          description={
            isOpen
              ? `Belum ada pendonor ${request.blood_type} yang bersedia di ${request.city}. Halaman ini memeriksa lagi setiap menit.`
              : "Tidak ada pendonor yang dicocokkan sebelum permintaan ini ditutup."
          }
        />
      )}
    </section>
  );
}

type DonorItemProps = {
  row: DonorRow;
  number: number;
  request: BloodRequest;
  showAvailability: boolean;
  inviting: boolean;
  disabled: boolean;
  onInvite: () => void;
};

function DonorItem({
  row: { match, available, canInvite },
  number,
  request,
  showAvailability,
  inviting,
  disabled,
  onInvite,
}: DonorItemProps) {
  const isUnavailable = showAvailability && match.status === "matched" && !available;

  return (
    <li className="flex min-h-16 flex-wrap items-center gap-x-4 gap-y-2 px-5 py-3">
      <BloodTypeBadge type={request.blood_type} />
      <div className="min-w-0 flex-1">
        {/* The API sends no names, so donors are told apart by the start of their ID. */}
        <p className="font-semibold">
          Pendonor <span className="data">{match.donor_id.slice(0, 8)}</span>
        </p>
        <p className="text-muted">
          {request.city}
          {match.distance_km > 0 ? (
            <>
              , <span className="data">{formatDistance(match.distance_km)}</span> dari rumah sakit
            </>
          ) : null}
        </p>
      </div>
      {isUnavailable ? <p className="text-muted">Sedang tidak tersedia</p> : <MatchStatusBadge status={match.status} />}
      {canInvite ? (
        <Button onClick={onInvite} disabled={disabled} aria-label={`Undang pendonor ${number}`}>
          {inviting ? "Mengundang..." : "Undang"}
        </Button>
      ) : null}
    </li>
  );
}
