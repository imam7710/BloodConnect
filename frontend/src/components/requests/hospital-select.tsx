"use client";

import { Search } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ErrorBanner } from "@/components/ui/error-banner";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { errorMessage } from "@/lib/api/errors";
import { useHospitals } from "@/lib/api/hospitals";
import type { SelectedHospital } from "@/lib/validation/blood-request";
import { citySchema } from "@/lib/validation/donor-profile";

type HospitalSelectProps = {
  value: SelectedHospital | undefined;
  onChange: (hospital: SelectedHospital | undefined) => void;
  error?: string;
};

export function HospitalSelect({ value, onChange, error }: HospitalSelectProps) {
  const [input, setInput] = useState("");
  const [inputError, setInputError] = useState<string>();
  const [city, setCity] = useState("");
  const hospitals = useHospitals(city);

  function search() {
    const parsed = citySchema.safeParse(input);
    setInputError(parsed.error?.issues[0]?.message);
    if (parsed.success && parsed.data !== city) {
      setCity(parsed.data);
      onChange(undefined);
    }
  }

  const note = inputError ?? error;

  return (
    <fieldset className="grid gap-3" aria-describedby="hospital-note">
      <legend className="mb-1.5 font-semibold">Rumah sakit</legend>
      <div className="flex gap-2">
        <Input
          id="hospital-city"
          aria-label="Kota rumah sakit"
          placeholder="Nama kota, misalnya Bandung"
          value={input}
          aria-invalid={note ? true : undefined}
          onChange={(event) => setInput(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              search();
            }
          }}
        />
        <Button variant="secondary" onClick={search}>
          <Search aria-hidden size={16} strokeWidth={1.5} />
          Cari
        </Button>
      </div>
      <p id="hospital-note" className="text-warning" hidden={!note}>
        {note}
      </p>
      {city === "" ? null : hospitals.isPending ? (
        <div className="grid gap-2" aria-busy="true">
          <Skeleton className="h-14" />
          <Skeleton className="h-14" />
        </div>
      ) : hospitals.error ? (
        <ErrorBanner message={errorMessage(hospitals.error)} onRetry={() => hospitals.refetch()} />
      ) : hospitals.data.length === 0 ? (
        <p role="status" className="text-muted">
          Tidak ada rumah sakit yang ditemukan di {city}. Periksa ejaan atau coba kota terdekat.
        </p>
      ) : (
        <ul className="max-h-80 divide-y divide-line overflow-y-auto rounded-control border border-line bg-surface">
          {hospitals.data.map((hospital) => (
            <li key={hospital.external_id}>
              <label className="flex cursor-pointer items-start gap-3 px-4 py-3 hover:bg-canvas has-checked:bg-neutral-tint">
                <input
                  type="radio"
                  name="hospital"
                  className="mt-0.5 size-4 shrink-0 accent-ink"
                  checked={value?.external_id === hospital.external_id}
                  onChange={() => onChange({ ...hospital, city })}
                />
                <span className="min-w-0">
                  <span className="block font-semibold">{hospital.name}</span>
                  <span className="block text-muted">{hospital.address}</span>
                </span>
              </label>
            </li>
          ))}
        </ul>
      )}
    </fieldset>
  );
}
