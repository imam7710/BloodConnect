"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { BloodTypeBadge } from "@/components/ui/blood-type-badge";
import { Button } from "@/components/ui/button";
import { ErrorBanner } from "@/components/ui/error-banner";
import { Skeleton } from "@/components/ui/skeleton";
import { RequestStatusBadge, UrgencyBadge } from "@/components/ui/status-badge";
import { useBloodRequest } from "@/lib/api/blood-requests";
import { ApiError, errorMessage } from "@/lib/api/errors";
import { formatDateTime } from "@/lib/format";
import { CancelRequestDialog } from "./cancel-request-dialog";
import { MatchedDonorsPanel } from "./matched-donors-panel";

export function RequestDetail({ id }: { id: string }) {
  const { data: request, error, isPending, refetch } = useBloodRequest(id);

  if (isPending) {
    return (
      <div className="grid gap-6" aria-busy="true">
        <Skeleton className="h-9 max-w-md" />
        <Skeleton className="h-40" />
        <Skeleton className="h-60" />
      </div>
    );
  }

  if (!request) {
    const missing = error instanceof ApiError && error.status === 404;

    return missing ? (
      <div className="grid justify-items-start gap-4">
        <h1 className="text-2xl font-bold">Permintaan tidak ditemukan</h1>
        <p className="text-muted">Permintaan ini tidak ada atau dibuat oleh akun lain.</p>
        <Button asChild variant="secondary">
          <Link href="/requests">Lihat permintaan Anda</Link>
        </Button>
      </div>
    ) : (
      <ErrorBanner message={errorMessage(error)} onRetry={() => refetch()} />
    );
  }

  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="grid gap-2">
          <h1 className="text-2xl font-bold">{request.hospital_name}</h1>
          <div className="flex flex-wrap items-center gap-2">
            <BloodTypeBadge type={request.blood_type} />
            <UrgencyBadge urgency={request.urgency} />
            <RequestStatusBadge status={request.status} />
          </div>
        </div>
        {request.status === "pending" ? <CancelRequestDialog id={request.id} /> : null}
      </div>

      <dl className="grid grid-cols-2 gap-x-6 gap-y-5 rounded-control border border-line bg-surface p-5 lg:grid-cols-4">
        <Item label="Dibutuhkan">
          <span className="data">{formatDateTime(request.needed_at)}</span>
        </Item>
        <Item label="Jumlah">
          <span className="data">{request.quantity}</span> kantong
        </Item>
        <Item label="Kota">{request.city}</Item>
        <Item label="Dibuat">
          <span className="data">{formatDateTime(request.created_at)}</span>
        </Item>
        {request.notes ? (
          <div className="col-span-full grid gap-1">
            <dt className="text-muted">Catatan</dt>
            <dd className="max-w-[70ch] break-words whitespace-pre-line">{request.notes}</dd>
          </div>
        ) : null}
      </dl>

      <MatchedDonorsPanel request={request} />
    </>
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
