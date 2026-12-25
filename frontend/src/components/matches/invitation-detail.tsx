"use client";

import { ArrowLeft } from "lucide-react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useMemo, type ReactNode } from "react";
import type { MapTiles } from "@/components/map/leaflet-map";
import { BloodTypeBadge } from "@/components/ui/blood-type-badge";
import { ErrorBanner } from "@/components/ui/error-banner";
import { Skeleton } from "@/components/ui/skeleton";
import { InvitationStatusBadge, UrgencyBadge } from "@/components/ui/status-badge";
import { useDonorRoute } from "@/lib/api/donor-matches";
import { errorMessage } from "@/lib/api/errors";
import type { BloodRequest } from "@/lib/api/types";
import { formatDateTime, formatDistance, formatDuration } from "@/lib/format";
import type { Invitation } from "@/lib/invitation-status";
import { routeKilometres, routeLines } from "@/lib/route";
import { RespondActions } from "./respond-actions";

const RouteMap = dynamic(() => import("@/components/map/route-map"), {
  ssr: false,
  loading: () => <Skeleton className="h-72 sm:h-96" />,
});

export function InvitationDetail({ invitation, tiles }: { invitation: Invitation; tiles: MapTiles }) {
  const { request, status, showRoute } = invitation;

  return (
    <div className="grid gap-4">
      <Link href="/matches" className="inline-flex h-10 items-center gap-2 font-semibold lg:hidden">
        <ArrowLeft aria-hidden size={16} strokeWidth={1.5} />
        Semua undangan
      </Link>
      <section
        aria-labelledby="invitation-title"
        className="overflow-hidden rounded-control border border-line bg-surface"
      >
        <div className="grid gap-5 p-5">
          <div className="grid gap-2">
            <h2 id="invitation-title" className="text-lg font-bold">
              {request.hospital_name}
            </h2>
            <div className="flex flex-wrap items-center gap-2">
              <BloodTypeBadge type={request.blood_type} />
              <UrgencyBadge urgency={request.urgency} />
              <InvitationStatusBadge status={status} />
            </div>
          </div>

          <StatusNote invitation={invitation} />

          <dl className="grid grid-cols-2 gap-x-6 gap-y-4">
            <Item label="Dibutuhkan">
              <span className="data">{formatDateTime(request.needed_at)}</span>
            </Item>
            <Item label="Kota">{request.city}</Item>
            {request.notes ? (
              <div className="col-span-full grid gap-1">
                <dt className="text-muted">Catatan pemohon</dt>
                <dd className="max-w-[70ch] break-words whitespace-pre-line">{request.notes}</dd>
              </div>
            ) : null}
          </dl>

          {status === "open" ? (
            <div className="flex flex-wrap gap-3">
              <RespondActions matchId={invitation.id} hospitalName={request.hospital_name} />
            </div>
          ) : null}
        </div>
        {showRoute ? <Route matchId={invitation.id} request={request} tiles={tiles} /> : null}
      </section>
    </div>
  );
}

function StatusNote({ invitation: { request, status } }: { invitation: Invitation }) {
  const requestEnd = request.status === "cancelled" ? "dibatalkan oleh pemohon" : "sudah terpenuhi";
  const note =
    status === "closed"
      ? `Permintaan ini ${requestEnd}, jadi undangan tidak perlu dijawab lagi.`
      : status === "accepted" && request.status === "cancelled"
        ? "Permintaan ini dibatalkan oleh pemohon. Anda tidak perlu datang."
        : status === "accepted" && request.status === "completed"
          ? "Permintaan ini sudah selesai. Terima kasih atas bantuan Anda."
          : status === "accepted"
            ? "Anda sudah menerima undangan ini. Datanglah ke rumah sakit sebelum waktu yang dibutuhkan. Pemohon mengonfirmasi donasi setelah selesai."
            : null;

  return note ? <p className="max-w-[60ch]">{note}</p> : null;
}

type RouteProps = {
  matchId: string;
  request: BloodRequest;
  tiles: MapTiles;
};

function Route({ matchId, request, tiles }: RouteProps) {
  const { data: route, error, isFetching, refetch } = useDonorRoute(matchId);
  const lines = useMemo(() => (route ? routeLines(route) : []), [route]);

  if (!route) {
    return (
      <div className="border-t border-line p-5" aria-busy={isFetching}>
        {isFetching ? (
          <Skeleton className="h-72 sm:h-96" />
        ) : (
          <ErrorBanner
            message={errorMessage(error, {
              502: "Rute belum bisa dihitung. Pastikan lokasi di profil pendonor sudah benar, lalu coba lagi.",
            })}
            onRetry={() => refetch()}
          />
        )}
      </div>
    );
  }

  return (
    <div className="border-t border-line">
      <dl className="grid grid-cols-2 gap-x-6 p-5">
        <Item label="Jarak">
          <span className="data text-lg">{formatDistance(routeKilometres(route))}</span>
        </Item>
        <Item label="Perkiraan waktu dengan mobil">
          <span className="data text-lg">{formatDuration(route.time)}</span>
        </Item>
      </dl>
      <RouteMap tiles={tiles} lines={lines} hospital={request} />
      {lines.length === 0 ? (
        <p className="border-t border-line px-5 py-3 text-muted">
          Garis rute tidak tersedia. Peta hanya menunjukkan lokasi rumah sakit.
        </p>
      ) : null}
    </div>
  );
}

function Item({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid content-start gap-1">
      <dt className="text-muted">{label}</dt>
      <dd className="font-semibold">{children}</dd>
    </div>
  );
}
