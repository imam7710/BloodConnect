"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Controller, useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { ErrorBanner } from "@/components/ui/error-banner";
import { Field, describe } from "@/components/ui/field";
import { Input, controlClass } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { URGENCY } from "@/components/ui/status-badge";
import { useCreateBloodRequest } from "@/lib/api/blood-requests";
import { errorMessage } from "@/lib/api/errors";
import { BLOOD_TYPES } from "@/lib/blood-types";
import {
  URGENCIES,
  bloodRequestSchema,
  type BloodRequestInput,
  type BloodRequestValues,
} from "@/lib/validation/blood-request";
import { HospitalSelect } from "./hospital-select";

export function RequestForm() {
  const router = useRouter();
  const create = useCreateBloodRequest();
  const {
    control,
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<BloodRequestInput, unknown, BloodRequestValues>({
    resolver: zodResolver(bloodRequestSchema),
    defaultValues: { quantity: 1, urgency: "normal", needed_at: "", notes: "" },
  });

  function onSubmit({ hospital, needed_at, ...values }: BloodRequestValues) {
    create.mutate(
      {
        ...values,
        needed_at: new Date(needed_at).toISOString(),
        hospital_external_id: hospital.external_id,
        hospital_name: hospital.name,
        city: hospital.city,
        latitude: hospital.latitude,
        longitude: hospital.longitude,
      },
      { onSuccess: (request) => router.push(`/requests/${request.id}`) },
    );
  }

  const busy = create.isPending || create.isSuccess;

  return (
    <form
      noValidate
      onSubmit={handleSubmit(onSubmit)}
      className="grid gap-6 rounded-control border border-line bg-surface p-5 sm:p-6"
    >
      {create.error ? <ErrorBanner message={errorMessage(create.error)} /> : null}
      <div className="grid items-start gap-5 sm:grid-cols-2">
        <Field id="blood_type" label="Golongan darah" error={errors.blood_type?.message}>
          <Select {...describe("blood_type", errors.blood_type?.message)} {...register("blood_type")}>
            <option value="">Pilih</option>
            {BLOOD_TYPES.map((type) => (
              <option key={type}>{type}</option>
            ))}
          </Select>
        </Field>
        <Field id="quantity" label="Jumlah kantong" error={errors.quantity?.message}>
          <Input
            type="number"
            min={1}
            max={100}
            inputMode="numeric"
            {...describe("quantity", errors.quantity?.message)}
            {...register("quantity", { valueAsNumber: true })}
          />
        </Field>
        <Field id="needed_at" label="Dibutuhkan pada" error={errors.needed_at?.message}>
          <Input
            type="datetime-local"
            {...describe("needed_at", errors.needed_at?.message)}
            {...register("needed_at")}
          />
        </Field>
        <Field id="urgency" label="Urgensi" error={errors.urgency?.message}>
          <Select {...describe("urgency", errors.urgency?.message)} {...register("urgency")}>
            {URGENCIES.map((urgency) => (
              <option key={urgency} value={urgency}>
                {URGENCY[urgency]?.label ?? urgency}
              </option>
            ))}
          </Select>
        </Field>
      </div>
      <Controller
        control={control}
        name="hospital"
        render={({ field }) => (
          <HospitalSelect value={field.value} onChange={field.onChange} error={errors.hospital?.message} />
        )}
      />
      <Field id="notes" label="Catatan (opsional)" error={errors.notes?.message}>
        <textarea
          rows={3}
          className={`${controlClass} h-auto py-2`}
          {...describe("notes", errors.notes?.message)}
          {...register("notes")}
        />
      </Field>
      <div className="flex flex-wrap gap-3">
        <Button type="submit" disabled={busy}>
          {busy ? "Menyimpan..." : "Buat permintaan"}
        </Button>
        <Button asChild variant="secondary">
          <Link href="/requests">Batal</Link>
        </Button>
      </div>
    </form>
  );
}
