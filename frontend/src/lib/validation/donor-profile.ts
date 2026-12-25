import { z } from "zod";
import { BLOOD_TYPES } from "@/lib/blood-types";

const LOCATION_MESSAGE = "Pilih lokasi di peta atau isi koordinatnya.";

/**
 * Donors are matched when their city contains the city of the request, so
 * "Kota Bandung" and "Bandung" are both saved as "Bandung".
 */
export const citySchema = z
  .string()
  .trim()
  .transform((city) =>
    city
      .replace(/^kota\s+/i, "")
      .replace(/\s+/g, " ")
      .replace(/(^|[\s'-])\p{Ll}/gu, (start) => start.toUpperCase()),
  )
  .pipe(
    z
      .string()
      .min(1, "Isi nama kota.")
      .regex(/^[\p{L}\s.'-]+$/u, "Nama kota hanya boleh berisi huruf."),
  );

export const donorProfileSchema = z
  .object({
    blood_type: z.enum(BLOOD_TYPES, "Pilih golongan darah."),
    city: citySchema,
    latitude: z.number(LOCATION_MESSAGE).min(-90, "Lintang antara -90 dan 90.").max(90, "Lintang antara -90 dan 90."),
    longitude: z
      .number(LOCATION_MESSAGE)
      .min(-180, "Bujur antara -180 dan 180.")
      .max(180, "Bujur antara -180 dan 180."),
  })
  .refine(({ latitude, longitude }) => latitude !== 0 || longitude !== 0, {
    path: ["latitude"],
    message: LOCATION_MESSAGE,
  });

export type DonorProfileInput = z.input<typeof donorProfileSchema>;
export type DonorProfileValues = z.output<typeof donorProfileSchema>;
