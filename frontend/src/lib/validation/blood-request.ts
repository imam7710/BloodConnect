import { z } from "zod";
import { BLOOD_TYPES } from "@/lib/blood-types";

export const URGENCIES = ["normal", "urgent", "critical"] as const;

export const bloodRequestSchema = z.object({
  blood_type: z.enum(BLOOD_TYPES, "Pilih golongan darah."),
  quantity: z
    .number("Isi jumlah kantong.")
    .int("Jumlah kantong harus bilangan bulat.")
    .min(1, "Minimal 1 kantong.")
    .max(100, "Maksimal 100 kantong."),
  urgency: z.enum(URGENCIES, "Pilih urgensi."),
  needed_at: z
    .string()
    .min(1, "Isi tanggal dan jam.")
    // The value of a datetime-local input has no time zone, so it is read as local time.
    .refine((value) => new Date(value).getTime() > Date.now(), "Pilih waktu yang akan datang."),
  hospital: z.object(
    {
      external_id: z.string(),
      name: z.string(),
      address: z.string(),
      latitude: z.number(),
      longitude: z.number(),
      city: z.string(),
    },
    "Cari kota, lalu pilih rumah sakit.",
  ),
  notes: z.string().trim().max(500, "Maksimal 500 karakter."),
});

export type BloodRequestInput = z.input<typeof bloodRequestSchema>;
export type BloodRequestValues = z.output<typeof bloodRequestSchema>;
export type SelectedHospital = BloodRequestValues["hospital"];
