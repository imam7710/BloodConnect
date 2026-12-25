"use client";

import { Search } from "lucide-react";
import dynamic from "next/dynamic";
import { useMemo, useState, type FormEvent } from "react";
import type { MapTiles } from "@/components/map/leaflet-map";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorBanner } from "@/components/ui/error-banner";
import { Field, describe } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useDonorProfile } from "@/lib/api/donor-profile";
import { errorMessage } from "@/lib/api/errors";
import { useHospitals } from "@/lib/api/hospitals";
import { citySchema } from "@/lib/validation/donor-profile";
import { HospitalList } from "./hospital-list";

const HospitalMap = dynamic(() => import("@/components/map/hospital-map"), {
  ssr: false,
  loading: () => <Skeleton className="h-72 lg:h-[calc(100dvh-13rem)]" />,
});

/** Starts with the city in the donor profile. A failed profile only means an empty search box. */
export function HospitalSearch({ tiles }: { tiles: MapTiles }) {
  const profile = useDonorProfile();

  return profile.isPending ? (
    <div className="grid gap-4" aria-busy="true">
      <Skeleton className="h-16 max-w-md" />
      <Skeleton className="h-72" />
    </div>
  ) : (
    <Directory tiles={tiles} initialCity={profile.data?.city ?? ""} />
  );
}

function Directory({ tiles, initialCity }: { tiles: MapTiles; initialCity: string }) {
  const [input, setInput] = useState(initialCity);
  const [inputError, setInputError] = useState<string>();
  const [city, setCity] = useState(initialCity);

  function search(event: FormEvent) {
    event.preventDefault();
    const parsed = citySchema.safeParse(input);
    setInputError(parsed.error?.issues[0]?.message);
    if (parsed.success) {
      setCity(parsed.data);
    }
  }

  return (
    <div className="grid gap-4">
      <form onSubmit={search} noValidate className="max-w-md">
        <Field id="city" label="Kota" error={inputError}>
          <div className="flex gap-2">
            <Input
              {...describe("city", inputError)}
              placeholder="Nama kota, misalnya Bandung"
              value={input}
              onChange={(event) => setInput(event.target.value)}
            />
            <Button type="submit">
              <Search aria-hidden size={16} strokeWidth={1.5} />
              Cari
            </Button>
          </div>
        </Field>
      </form>
      {city === "" ? (
        <div className="rounded-control border border-line bg-surface">
          <EmptyState title="Cari rumah sakit" description="Masukkan nama kota untuk melihat rumah sakit di sana." />
        </div>
      ) : (
        <Results key={city} city={city} tiles={tiles} />
      )}
    </div>
  );
}

function Results({ city, tiles }: { city: string; tiles: MapTiles }) {
  const { data: hospitals, error, isPending, refetch } = useHospitals(city);
  const [filter, setFilter] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const visible = useMemo(() => {
    const words = filter.trim().toLowerCase();
    return (hospitals ?? []).filter(({ name, address }) => `${name} ${address}`.toLowerCase().includes(words));
  }, [hospitals, filter]);

  if (isPending) {
    return (
      <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]" aria-busy="true">
        <Skeleton className="h-72" />
        <Skeleton className="h-72" />
      </div>
    );
  }

  if (!hospitals) {
    return <ErrorBanner message={errorMessage(error)} onRetry={() => refetch()} />;
  }

  if (hospitals.length === 0) {
    return (
      <div className="rounded-control border border-line bg-surface">
        <EmptyState
          title={`Tidak ada rumah sakit yang ditemukan di ${city}`}
          description="Periksa ejaan nama kota atau coba kota terdekat."
        />
      </div>
    );
  }

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
      <div className="order-last grid gap-3 lg:order-first">
        <Input
          aria-label="Saring nama atau alamat"
          placeholder="Saring nama atau alamat"
          value={filter}
          onChange={(event) => setFilter(event.target.value)}
        />
        <p role="status" className="text-muted">
          <span className="data">{visible.length}</span> rumah sakit di {city}. Pencarian memuat paling banyak{" "}
          <span className="data">20</span> per kota, jadi daftar ini mungkin tidak lengkap.
        </p>
        <HospitalList
          hospitals={visible}
          selectedId={selectedId}
          onSelect={setSelectedId}
          onClearFilter={() => setFilter("")}
        />
      </div>
      <div className="overflow-hidden rounded-control border border-line">
        <HospitalMap tiles={tiles} hospitals={visible} selectedId={selectedId} onSelect={setSelectedId} />
      </div>
    </div>
  );
}
