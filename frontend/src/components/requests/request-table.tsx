"use client";

import Link from "next/link";
import { useState } from "react";
import { BloodTypeBadge } from "@/components/ui/blood-type-badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorBanner } from "@/components/ui/error-banner";
import { Skeleton } from "@/components/ui/skeleton";
import { RequestStatusBadge, UrgencyBadge } from "@/components/ui/status-badge";
import { useBloodRequests } from "@/lib/api/blood-requests";
import { errorMessage } from "@/lib/api/errors";
import type { BloodRequest } from "@/lib/api/types";
import { formatDateTime } from "@/lib/format";
import { RequestFilters, type RequestFilterValues } from "./request-filters";

const NO_FILTER: RequestFilterValues = { status: "", bloodType: "" };

export function RequestTable() {
  const { data: requests, error, isPending, refetch } = useBloodRequests();
  const [filter, setFilter] = useState(NO_FILTER);

  if (isPending) {
    return (
      <div className="grid gap-3" aria-busy="true">
        <Skeleton className="h-10 max-w-sm" />
        <Skeleton className="h-64" />
      </div>
    );
  }

  if (!requests) {
    return <ErrorBanner message={errorMessage(error)} onRetry={() => refetch()} />;
  }

  if (requests.length === 0) {
    return (
      <div className="rounded-control border border-line bg-surface">
        <EmptyState
          title="Belum ada permintaan darah"
          description="Buat permintaan untuk mulai mencari pendonor yang cocok di kota rumah sakit."
          action={
            <Button asChild variant="secondary">
              <Link href="/requests/new">Buat permintaan pertama</Link>
            </Button>
          }
        />
      </div>
    );
  }

  const visible = requests.filter(
    (request) =>
      (filter.status === "" || request.status === filter.status) &&
      (filter.bloodType === "" || request.blood_type.toUpperCase() === filter.bloodType),
  );

  return (
    <div className="grid gap-4">
      <RequestFilters values={filter} onChange={setFilter} />
      <div className="overflow-hidden rounded-control border border-line bg-surface">
        {visible.length === 0 ? (
          <EmptyState
            title="Tidak ada yang cocok dengan saringan"
            description="Ubah status atau golongan darah untuk melihat permintaan lain."
            action={
              <Button variant="secondary" onClick={() => setFilter(NO_FILTER)}>
                Hapus saringan
              </Button>
            }
          />
        ) : (
          <>
            <Table requests={visible} />
            <CompactList requests={visible} />
          </>
        )}
      </div>
    </div>
  );
}

function Table({ requests }: { requests: BloodRequest[] }) {
  return (
    <table className="hidden w-full text-left md:table">
      <thead className="border-b border-line text-muted">
        <tr>
          {["Golongan", "Rumah sakit", "Kantong", "Dibutuhkan", "Urgensi", "Status"].map((heading) => (
            <th key={heading} scope="col" className="px-5 py-3 font-medium">
              {heading}
            </th>
          ))}
        </tr>
      </thead>
      <tbody className="divide-y divide-line">
        {requests.map((request) => (
          <tr key={request.id} className="relative hover:bg-canvas">
            <td className="px-5 py-3">
              <BloodTypeBadge type={request.blood_type} />
            </td>
            <td className="px-5 py-3">
              {/* The link covers the whole row. */}
              <Link href={`/requests/${request.id}`} className="font-semibold after:absolute after:inset-0">
                {request.hospital_name}
              </Link>
              <p className="text-muted">{request.city}</p>
            </td>
            <td className="data px-5 py-3">{request.quantity}</td>
            <td className="data px-5 py-3 whitespace-nowrap">{formatDateTime(request.needed_at)}</td>
            <td className="px-5 py-3">
              <UrgencyBadge urgency={request.urgency} />
            </td>
            <td className="px-5 py-3">
              <RequestStatusBadge status={request.status} />
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function CompactList({ requests }: { requests: BloodRequest[] }) {
  return (
    <ul className="divide-y divide-line md:hidden">
      {requests.map((request) => (
        <li key={request.id}>
          <Link href={`/requests/${request.id}`} className="grid gap-2 px-4 py-4">
            <span className="flex items-center gap-2">
              <BloodTypeBadge type={request.blood_type} />
              <UrgencyBadge urgency={request.urgency} />
              <RequestStatusBadge status={request.status} />
            </span>
            <span className="font-semibold">{request.hospital_name}</span>
            <span className="text-muted">
              <span className="data">{request.quantity}</span> kantong,{" "}
              <span className="data">{formatDateTime(request.needed_at)}</span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
