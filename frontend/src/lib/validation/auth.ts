import { z } from "zod";

const email = z.string().trim().min(1, "Isi alamat email.").pipe(z.email("Format email belum benar."));

export const loginSchema = z.object({
  email,
  password: z.string().min(1, "Isi kata sandi."),
});

export const registerSchema = z.object({
  name: z.string().trim().min(1, "Isi nama lengkap."),
  email,
  phone: z
    .string()
    .trim()
    .min(1, "Isi nomor telepon.")
    .regex(/^\+?[0-9][0-9\s-]{7,18}$/, "Gunakan angka, misalnya 0812 3456 7890."),
  password: z
    .string()
    .min(8, "Kata sandi minimal 8 karakter.")
    // user_service hashes with bcrypt, which rejects anything over 72 bytes.
    .refine((value) => new TextEncoder().encode(value).length <= 72, "Kata sandi terlalu panjang.")
    .refine((value) => value.trim() !== "", "Kata sandi tidak boleh hanya berisi spasi."),
});

export type LoginValues = z.infer<typeof loginSchema>;
export type RegisterValues = z.infer<typeof registerSchema>;
