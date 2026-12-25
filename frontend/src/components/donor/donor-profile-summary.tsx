"use client";

import { useState, type ReactNode } from "react";
import type { MapTiles } from "@/components/map/leaflet-map";
import { BloodTypeBadge } from "@/components/ui/blood-type-badge";
import { Button } from "@/components/ui/button";
import { ErrorBanner } from "@/components/ui/error-banner";
import { Skeleton } from "@/components/ui/skeleton";
import { isProfileComplete, useDonorProfile } from "@/lib/api/donor-profile";
import { errorMessage } from "@/lib/api/errors";
import type { DonorProfile } from "@/lib/api/types";
import { formatDate } from "@/lib/format";
import { AvailabilityToggle } from "./availability-toggle";
import { DonorProfileForm } from "./donor-profile-form";

export function DonorProfileSummary({ tiles }: { tiles: MapTiles }) {
  const { data: profile, error, isPending, refetch } = useDonorProfile();
  const [editing, setEditing] = useState(false);
  const complete = profile !== undefined && isProfileComplete(profile);

  return (
    <section aria-labelledby="donor-profile-title" className="rounded-control border border-line bg-surface">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-4">
        <h2 id="donor-profile-title" className="text-base font-bold">
          Profil pendonor
        </h2>
        {complete ? <AvailabilityToggle available={profile.is_available} /> : null}
      </div>
      {isPending ? (
        <div className="grid gap-4 p-5 sm:grid-cols-4" aria-busy="true">
          {[0, 1, 2, 3].map((key) => (
            <Skeleton key={key} className="h-11" />
          ))}
        </div>
      ) : !profile ? (
        <div className="p-5">
          <ErrorBanner message={errorMessage(error)} onRetry={() => refetch()} />
        </div>
      ) : editing ? (
        <DonorProfileForm
          profile={profile}
          tiles={tiles}
          onSaved={() => setEditing(false)}
          onCancel={() => setEditing(false)}
        />
      ) : complete ? (
        <Details profile={profile} onEdit={() => setEditing(true)} />
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-4 p-5">
          <p className="max-w-[60ch] text-muted">
            Ingin menjadi pendonor? Isi golongan darah, kota, dan lokasi supaya Anda bisa dicocokkan dengan permintaan
            darah.
          </p>
          <Button variant="secondary" onClick={() => setEditing(true)}>
            Lengkapi profil
          </Button>
        </div>
      )}
    </section>
  );
}

function Details({ profile, onEdit }: { profile: DonorProfile; onEdit: () => void }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-5 p-5">
      <dl className="flex flex-wrap gap-x-12 gap-y-5">
        <Item label="Golongan darah">
          <BloodTypeBadge type={profile.blood_type} />
        </Item>
        <Item label="Kota">{profile.city}</Item>
        <Item label="Donor terakhir">
          {profile.last_donation_date ? (
            <span className="data">{formatDate(profile.last_donation_date)}</span>
          ) : (
            "Belum ada catatan"
          )}
        </Item>
      </dl>
      <Button variant="secondary" onClick={onEdit}>
        Ubah profil
      </Button>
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
