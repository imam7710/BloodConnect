import type { Metadata } from "next";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "Halaman tidak ditemukan" };

export default function NotFound() {
  return (
    <main className="mx-auto grid max-w-md justify-items-start gap-4 px-4 py-24">
      <h1 className="text-2xl font-bold">Halaman tidak ditemukan</h1>
      <p className="text-muted">Alamat yang Anda buka tidak ada atau sudah dipindahkan.</p>
      <Button asChild variant="secondary">
        <Link href="/">Ke halaman utama</Link>
      </Button>
    </main>
  );
}
