"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import type { MapTiles } from "@/components/map/leaflet-map";
import { BloodTypeBadge } from "@/components/ui/blood-type-badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorBanner } from "@/components/ui/error-banner";
import { Skeleton } from "@/components/ui/skeleton";
import { InvitationStatusBadge, UrgencyBadge } from "@/components/ui/status-badge";
import { useInvitations } from "@/lib/api/donor-matches";
import { errorMessage } from "@/lib/api/errors";
import { formatDateTime } from "@/lib/format";
import { toInvitations, type Invitation } from "@/lib/invitation-status";
import { InvitationDetail } from "./invitation-detail";

export function InvitationList({ tiles }: { tiles: MapTiles }) {
  const selectedId = useSearchParams().get("id");
  const { data: matches, error, isPending, refetch } = useInvitations();

  if (isPending) {
    return (
      <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]" aria-busy="true">
        <Skeleton className="h-72" />
        <Skeleton className="hidden h-72 lg:block" />
      </div>
    );
  }

  if (!matches) {
    return <ErrorBanner message={errorMessage(error)} onRetry={() => refetch()} />;
  }

  const invitations = toInvitations(matches);
  if (invitations.length === 0) {
    return (
      <div className="rounded-control border border-line bg-surface">
        <EmptyState
          title="Belum ada undangan"
          description="Undangan masuk setelah profil pendonor lengkap, status Anda bersedia, dan ada pemohon yang mengundang."
          action={
            <Button asChild variant="secondary">
              <Link href="/dashboard">Periksa profil pendonor</Link>
            </Button>
          }
        />
      </div>
    );
  }

  const selected = invitations.find(({ id }) => id === selectedId);

  // On a phone, the detail takes the place of the list.
  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
      <ul
        aria-label="Daftar undangan"
        className={`divide-y divide-line overflow-hidden rounded-control border border-line bg-surface ${selected ? "hidden lg:block" : ""}`}
      >
        {invitations.map((invitation) => (
          <InvitationItem key={invitation.id} invitation={invitation} isSelected={invitation === selected} />
        ))}
      </ul>
      {selected ? (
        <InvitationDetail key={selected.id} invitation={selected} tiles={tiles} />
      ) : (
        <div className="hidden rounded-control border border-line bg-surface lg:block">
          <EmptyState
            title="Pilih undangan"
            description="Rincian permintaan, jarak, waktu tempuh, dan rute ke rumah sakit tampil di sini."
          />
        </div>
      )}
    </div>
  );
}

function InvitationItem({ invitation, isSelected }: { invitation: Invitation; isSelected: boolean }) {
  const { id, request, status } = invitation;

  return (
    <li>
      <Link
        href={`/matches?id=${id}`}
        scroll={false}
        aria-current={isSelected ? "true" : undefined}
        className="flex items-start gap-4 px-5 py-4 hover:bg-canvas aria-[current=true]:bg-neutral-tint"
      >
        <BloodTypeBadge type={request.blood_type} />
        <span className="grid min-w-0 flex-1 gap-2">
          <span>
            <span className="block font-semibold">{request.hospital_name}</span>
            <span className="block text-muted">
              {request.city}, <span className="data">{formatDateTime(request.needed_at)}</span>
            </span>
          </span>
          <span className="flex flex-wrap gap-2">
            <InvitationStatusBadge status={status} />
            {status === "open" ? <UrgencyBadge urgency={request.urgency} /> : null}
          </span>
        </span>
      </Link>
    </li>
  );
}
