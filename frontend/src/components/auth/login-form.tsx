"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { ErrorBanner } from "@/components/ui/error-banner";
import { Field, describe } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { authRequest } from "@/lib/api/client";
import { errorMessage } from "@/lib/api/errors";
import { loginSchema, type LoginValues } from "@/lib/validation/auth";

export function LoginForm({ next, justRegistered }: { next: string; justRegistered: boolean }) {
  const [failure, setFailure] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting, isSubmitSuccessful },
  } = useForm<LoginValues>({ resolver: zodResolver(loginSchema), defaultValues: { email: "", password: "" } });

  async function onSubmit(values: LoginValues) {
    setFailure(null);
    try {
      await authRequest("login", values);
      window.location.assign(next);
    } catch (error) {
      setFailure(errorMessage(error, { 401: "Email atau kata sandi salah." }));
    }
  }

  const busy = isSubmitting || (isSubmitSuccessful && failure === null);

  return (
    <form method="post" noValidate onSubmit={handleSubmit(onSubmit)} className="grid gap-5">
      {justRegistered ? (
        <p role="status" className="rounded-control border border-success bg-success-tint px-4 py-3">
          Akun Anda sudah dibuat. Masuk untuk melanjutkan.
        </p>
      ) : null}
      {failure ? <ErrorBanner message={failure} /> : null}
      <Field id="email" label="Email" error={errors.email?.message}>
        <Input type="email" autoComplete="email" {...describe("email", errors.email?.message)} {...register("email")} />
      </Field>
      <Field id="password" label="Kata sandi" error={errors.password?.message}>
        <Input
          type="password"
          autoComplete="current-password"
          {...describe("password", errors.password?.message)}
          {...register("password")}
        />
      </Field>
      <Button type="submit" disabled={busy}>
        {busy ? "Memproses..." : "Masuk"}
      </Button>
    </form>
  );
}
