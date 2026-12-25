import type { Metadata } from "next";
import Link from "next/link";
import { RegisterForm } from "@/components/auth/register-form";
import { safeNextPath } from "@/lib/server/session";

export const metadata: Metadata = { title: "Daftar" };

export default async function RegisterPage({ searchParams }: PageProps<"/register">) {
  const next = safeNextPath((await searchParams).next);

  return (
    <div className="grid gap-6">
      <div className="grid gap-1">
        <h1 className="text-2xl font-bold">Daftar</h1>
        <p className="text-muted">
          Satu akun bisa dipakai untuk meminta darah dan menjadi pendonor. Sudah punya akun?{" "}
          <Link
            href={`/login?next=${encodeURIComponent(next)}`}
            className="font-semibold text-ink underline underline-offset-4"
          >
            Masuk
          </Link>
        </p>
      </div>
      <RegisterForm next={next} />
    </div>
  );
}
