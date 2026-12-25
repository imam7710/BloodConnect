import type { Metadata } from "next";
import Link from "next/link";
import { LoginForm } from "@/components/auth/login-form";
import { safeNextPath } from "@/lib/server/session";

export const metadata: Metadata = { title: "Masuk" };

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const params = await searchParams;
  const next = safeNextPath(params.next);

  return (
    <div className="grid gap-6">
      <div className="grid gap-1">
        <h1 className="text-2xl font-bold">Masuk</h1>
        <p className="text-muted">
          Belum punya akun?{" "}
          <Link
            href={`/register?next=${encodeURIComponent(next)}`}
            className="font-semibold text-ink underline underline-offset-4"
          >
            Daftar
          </Link>
        </p>
      </div>
      <LoginForm next={next} justRegistered={params.registered === "1"} />
    </div>
  );
}
