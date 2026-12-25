"use client";

import Link from "next/link";
import { BloodTypeBadge } from "@/components/ui/blood-type-badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorBanner } from "@/components/ui/error-banner";
import { Skeleton } from "@/components/ui/skeleton";
import { DonationStatusBadge } from "@/components/ui/status-badge";
import { useBloodRequests } from "@/lib/api/blood-requests";
import { useDonations } from "@/lib/api/donations";
import { errorMessage } from "@/lib/api/errors";
import { donationRows, type DonationRow } from "@/lib/donation-rows";
import { formatDateTime } from "@/lib/format";
import { CompleteDonationDialog } from "./complete-donation-dialog";

export function DonationTable() {
  const donations = useDonations();
  const requests = useBloodRequests();

  if (donations.isPending || requests.isPending) {
    return <Skeleton className="h-64" />;
  }

  if (!donations.data || !requests.data) {
    return (
      <ErrorBanner
        message={errorMessage(donations.error ?? requests.error)}
        onRetry={() => {
          void donations.refetch();
          void requests.refetch();
        }}
      />
    );
  }

  const rows = donationRows(donations.data, requests.data);

  return (
    <div className="overflow-hidden rounded-control border border-line bg-surface">
      {rows.length === 0 ? (
        <EmptyState
          title="Belum ada donasi"
          description="Undang pendonor dari halaman permintaan darah. Donasi muncul di sini setelah mereka menerima."
          action={
            <Button asChild variant="secondary">
              <Link href="/requests">Lihat permintaan darah</Link>
            </Button>
          }
        />
      ) : (
        <>
          <Table rows={rows} />
          <CompactList rows={rows} />
        </>
      )}
    </div>
  );
}

function Table({ rows }: { rows: DonationRow[] }) {
  return (
    <table className="hidden w-full text-left md:table">
      <thead className="border-b border-line text-muted">
        <tr>
          {["Golongan", "Rumah sakit", "Pendonor", "Tanggal", "Status"].map((heading) => (
            <th key={heading} scope="col" className="px-5 py-3 font-medium">
              {heading}
            </th>
          ))}
          <th scope="col" className="px-5 py-3">
            <span className="sr-only">Tindakan</span>
          </th>
        </tr>
      </thead>
      <tbody className="divide-y divide-line">
        {rows.map((row) => (
          <tr key={row.donation.id}>
            <td className="px-5 py-3">{row.request ? <BloodTypeBadge type={row.request.blood_type} /> : null}</td>
            <td className="px-5 py-3">
              <RequestLink row={row} />
            </td>
            <td className="data px-5 py-3">{row.donation.donor_id.slice(0, 8)}</td>
            <td className="px-5 py-3">
              <DonationDate row={row} />
            </td>
            <td className="px-5 py-3">
              <DonationStatusBadge status={row.status} />
            </td>
            <td className="px-5 py-3 text-right">
              <CompleteAction row={row} />
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function CompactList({ rows }: { rows: DonationRow[] }) {
  return (
    <ul className="divide-y divide-line md:hidden">
      {rows.map((row) => (
        <li key={row.donation.id} className="grid justify-items-start gap-2 px-4 py-4">
          <span className="flex flex-wrap items-center gap-2">
            {row.request ? <BloodTypeBadge type={row.request.blood_type} /> : null}
            <DonationStatusBadge status={row.status} />
          </span>
          <RequestLink row={row} />
          <span className="text-muted">
            Pendonor <span className="data">{row.donation.donor_id.slice(0, 8)}</span>
          </span>
          <DonationDate row={row} />
          <CompleteAction row={row} />
        </li>
      ))}
    </ul>
  );
}

function RequestLink({ row: { donation, request } }: { row: DonationRow }) {
  return (
    <Link href={`/requests/${donation.blood_request_id}`} className="font-semibold underline-offset-4 hover:underline">
      {request?.hospital_name ?? "Lihat permintaan"}
    </Link>
  );
}

function DonationDate({ row: { donation } }: { row: DonationRow }) {
  return (
    <span className="text-muted">
      {donation.donation_date ? "Dikonfirmasi " : "Diterima "}
      <span className="data whitespace-nowrap text-ink">
        {formatDateTime(donation.donation_date ?? donation.created_at)}
      </span>
    </span>
  );
}

function CompleteAction({ row: { donation, status } }: { row: DonationRow }) {
  return status === "pending" ? (
    <CompleteDonationDialog id={donation.id} donorLabel={donation.donor_id.slice(0, 8)} />
  ) : null;
}
