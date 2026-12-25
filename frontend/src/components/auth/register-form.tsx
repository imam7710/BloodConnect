"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { ErrorBanner } from "@/components/ui/error-banner";
import { Field, describe } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { authRequest } from "@/lib/api/client";
import { ApiError, errorMessage } from "@/lib/api/errors";
import { registerSchema, type RegisterValues } from "@/lib/validation/auth";

export function RegisterForm({ next }: { next: string }) {
  const [failure, setFailure] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: { name: "", email: "", phone: "", password: "" },
  });

  async function onSubmit(values: RegisterValues) {
    setFailure(null);
    try {
      const { signed_in } = await authRequest<{ signed_in: boolean }>("register", values);
      setDone(true);
      window.location.assign(signed_in ? next : `/login?registered=1&next=${encodeURIComponent(next)}`);
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) {
        setError("email", { message: "Email ini sudah terdaftar. Gunakan email lain atau masuk." }, { shouldFocus: true });
        return;
      }
      setFailure(errorMessage(error));
    }
  }

  const busy = isSubmitting || done;

  return (
    <form method="post" noValidate onSubmit={handleSubmit(onSubmit)} className="grid gap-5">
      {failure ? <ErrorBanner message={failure} /> : null}
      <Field id="name" label="Nama lengkap" error={errors.name?.message}>
        <Input autoComplete="name" {...describe("name", errors.name?.message)} {...register("name")} />
      </Field>
      <Field id="email" label="Email" error={errors.email?.message}>
        <Input type="email" autoComplete="email" {...describe("email", errors.email?.message)} {...register("email")} />
      </Field>
      <Field id="phone" label="Nomor telepon" error={errors.phone?.message}>
        <Input type="tel" autoComplete="tel" {...describe("phone", errors.phone?.message)} {...register("phone")} />
      </Field>
      <Field id="password" label="Kata sandi" hint="Minimal 8 karakter." error={errors.password?.message}>
        <Input
          type="password"
          autoComplete="new-password"
          {...describe("password", errors.password?.message)}
          {...register("password")}
        />
      </Field>
      <Button type="submit" disabled={busy}>
        {busy ? "Memproses..." : "Buat akun"}
      </Button>
    </form>
  );
}
