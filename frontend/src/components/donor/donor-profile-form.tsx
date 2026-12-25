"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch } from "react-hook-form";
import type { MapTiles } from "@/components/map/leaflet-map";
import { LocationPicker } from "@/components/map/location-picker";
import { Button } from "@/components/ui/button";
import { ErrorBanner } from "@/components/ui/error-banner";
import { Field, describe } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { useUpdateDonorProfile } from "@/lib/api/donor-profile";
import { errorMessage } from "@/lib/api/errors";
import type { DonorProfile } from "@/lib/api/types";
import { BLOOD_TYPES, type BloodType } from "@/lib/blood-types";
import { donorProfileSchema, type DonorProfileInput, type DonorProfileValues } from "@/lib/validation/donor-profile";

type DonorProfileFormProps = {
  profile: DonorProfile;
  tiles: MapTiles;
  onSaved: () => void;
  onCancel?: () => void;
};

export function DonorProfileForm({ profile, tiles, onSaved, onCancel }: DonorProfileFormProps) {
  const update = useUpdateDonorProfile();
  const hasLocation = profile.latitude !== 0 || profile.longitude !== 0;
  const {
    control,
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<DonorProfileInput, unknown, DonorProfileValues>({
    resolver: zodResolver(donorProfileSchema),
    defaultValues: {
      blood_type: profile.blood_type.toUpperCase() as BloodType,
      city: profile.city,
      latitude: hasLocation ? profile.latitude : undefined,
      longitude: hasLocation ? profile.longitude : undefined,
    },
  });

  const [latitude, longitude] = useWatch({ control, name: ["latitude", "longitude"] });
  const position =
    Number.isFinite(latitude) && Number.isFinite(longitude) && Math.abs(latitude) <= 90 && Math.abs(longitude) <= 180
      ? { latitude, longitude }
      : null;

  return (
    <form
      noValidate
      onSubmit={handleSubmit((values) => update.mutate(values, { onSuccess: onSaved }))}
      className="grid gap-6 p-5"
    >
      {update.error ? <ErrorBanner message={errorMessage(update.error)} /> : null}
      <div className="grid gap-6 lg:grid-cols-[18rem_1fr]">
        <div className="grid content-start gap-5">
          <Field id="blood_type" label="Golongan darah" error={errors.blood_type?.message}>
            <Select {...describe("blood_type", errors.blood_type?.message)} {...register("blood_type")}>
              <option value="">Pilih</option>
              {BLOOD_TYPES.map((type) => (
                <option key={type}>{type}</option>
              ))}
            </Select>
          </Field>
          <Field id="city" label="Kota" hint="Nama kota saja, misalnya Bandung." error={errors.city?.message}>
            <Input
              autoComplete="address-level2"
              {...describe("city", errors.city?.message)}
              {...register("city")}
            />
          </Field>
          <Field id="latitude" label="Lintang" error={errors.latitude?.message}>
            <Input
              type="number"
              step="any"
              className="data"
              {...describe("latitude", errors.latitude?.message)}
              {...register("latitude", { valueAsNumber: true })}
            />
          </Field>
          <Field id="longitude" label="Bujur" error={errors.longitude?.message}>
            <Input
              type="number"
              step="any"
              className="data"
              {...describe("longitude", errors.longitude?.message)}
              {...register("longitude", { valueAsNumber: true })}
            />
          </Field>
        </div>
        <div className="grid content-start gap-1.5">
          <p className="font-semibold">Lokasi Anda</p>
          <p className="text-muted">Klik peta untuk mengisi koordinat. Dipakai untuk menghitung jarak ke rumah sakit.</p>
          <LocationPicker
            tiles={tiles}
            value={position}
            onChange={(picked) => {
              setValue("latitude", picked.latitude, { shouldDirty: true, shouldValidate: true });
              setValue("longitude", picked.longitude, { shouldDirty: true, shouldValidate: true });
            }}
          />
        </div>
      </div>
      <div className="flex gap-3">
        <Button type="submit" disabled={update.isPending}>
          {update.isPending ? "Menyimpan..." : "Simpan profil"}
        </Button>
        {onCancel ? (
          <Button variant="secondary" onClick={onCancel}>
            Batal
          </Button>
        ) : null}
      </div>
    </form>
  );
}
