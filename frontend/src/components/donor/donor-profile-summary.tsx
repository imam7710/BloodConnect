"use client";

import type { ReactNode } from "react";
import { BloodTypeBadge } from "@/components/ui/blood-type-badge";
import { ErrorBanner } from "@/components/ui/error-banner";
import { Skeleton } from "@/components/ui/skeleton";
import { useDonorProfile } from "@/lib/api/donor-profile";
import { errorMessage } from "@/lib/api/errors";
import type { DonorProfile } from "@/lib/api/types";
import { formatDate } from "@/lib/format";

export function DonorProfileSummary() {
  const { data: profile, error, isPending, refetch } = useDonorProfile();

  return (
    <section aria-labelledby="donor-profile-title" className="rounded-control border border-line bg-surface">
      <h2 id="donor-profile-title" className="border-b border-line px-5 py-4 text-base font-bold">
        Profil pendonor
      </h2>
      {isPending ? (
        <div className="grid gap-4 p-5 sm:grid-cols-4" aria-busy="true">
          {[0, 1, 2, 3].map((key) => (
            <Skeleton key={key} className="h-11" />
          ))}
        </div>
      ) : error ? (
        <div className="p-5">
          <ErrorBanner message={errorMessage(error)} onRetry={() => refetch()} />
        </div>
      ) : (
        <Details profile={profile} />
      )}
    </section>
  );
}

function Details({ profile }: { profile: DonorProfile }) {
  return (
    <dl className="grid grid-cols-2 gap-x-6 gap-y-5 p-5 sm:grid-cols-4">
      <Item label="Golongan darah">
        {profile.blood_type ? <BloodTypeBadge type={profile.blood_type} /> : "Belum diisi"}
      </Item>
      <Item label="Kota">{profile.city || "Belum diisi"}</Item>
      <Item label="Status">{profile.is_available ? "Bersedia donor" : "Tidak tersedia"}</Item>
      <Item label="Donor terakhir">
        {profile.last_donation_date ? (
          <span className="data">{formatDate(profile.last_donation_date)}</span>
        ) : (
          "Belum ada catatan"
        )}
      </Item>
    </dl>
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
