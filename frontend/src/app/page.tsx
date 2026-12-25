import { cookies } from "next/headers";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { BLOOD_TYPES } from "@/lib/blood-types";
import { SESSION_COOKIE, readSession } from "@/lib/server/session";

const STEPS = [
  {
    title: "Buat permintaan",
    body: "Pilih golongan darah, jumlah kantong, rumah sakit, dan kapan darah dibutuhkan.",
  },
  {
    title: "Pendonor dicocokkan",
    body: "Sistem mencari pendonor dengan golongan darah dan kota yang sama, lalu memeriksa lagi setiap jam.",
  },
  {
    title: "Undang pendonor",
    body: "Undangan dikirim ke pendonor yang Anda pilih. Mereka bisa menerima atau menolak.",
  },
  {
    title: "Konfirmasi donasi",
    body: "Tandai donasi selesai setelah darah didonorkan. Permintaan ditutup saat jumlahnya terpenuhi.",
  },
];

export default async function LandingPage() {
  const session = readSession((await cookies()).get(SESSION_COOKIE)?.value);

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="border-b border-line bg-surface">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6">
          <span className="text-base font-bold tracking-tight">BloodConnect</span>
          <Button asChild variant="secondary">
            <Link href={session ? "/dashboard" : "/login"}>{session ? "Buka dashboard" : "Masuk"}</Link>
          </Button>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 sm:px-6">
        <section className="grid gap-10 py-12 sm:py-20 lg:grid-cols-[1.2fr_1fr] lg:gap-16">
          <div className="grid content-center justify-items-start gap-6">
            <h1 className="text-4xl leading-[1.1] font-bold sm:text-5xl">
              Hubungkan pasien dengan pendonor darah di kota yang sama
            </h1>
            <p className="max-w-[52ch] text-base leading-relaxed text-muted">
              Buat permintaan darah untuk rumah sakit tertentu, lalu undang pendonor yang golongan darahnya cocok. Jika
              Anda ingin membantu, daftar sebagai pendonor dan tunggu undangan.
            </p>
            <div className="flex flex-wrap gap-3">
              <Button asChild>
                <Link href={session ? "/requests/new" : "/register?next=/requests/new"}>Minta darah</Link>
              </Button>
              <Button asChild variant="secondary">
                <Link href={session ? "/dashboard" : "/register"}>Daftar pendonor</Link>
              </Button>
            </div>
          </div>

          <ul
            aria-label="Golongan darah yang didukung"
            className="grid grid-cols-4 self-center border-t border-l border-line lg:grid-cols-2"
          >
            {BLOOD_TYPES.map((type) => (
              <li
                key={type}
                className="data grid h-20 place-items-center border-r border-b border-line bg-surface text-2xl font-semibold text-crimson sm:text-3xl lg:h-24"
              >
                {type}
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="steps-title" className="border-t border-line py-12 sm:py-16">
          <h2 id="steps-title" className="text-2xl font-bold">
            Dari permintaan sampai donasi
          </h2>
          <ol className="mt-8 grid gap-x-8 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((step, index) => (
              <li key={step.title} className="border-t border-ink pt-4">
                <span className="data text-muted">{index + 1}</span>
                <h3 className="mt-3 text-base font-bold">{step.title}</h3>
                <p className="mt-1 leading-relaxed text-muted">{step.body}</p>
              </li>
            ))}
          </ol>
        </section>
      </main>

      <footer className="border-t border-line">
        <p className="mx-auto max-w-6xl px-4 py-6 text-muted sm:px-6">
          Dalam keadaan darurat, hubungi rumah sakit atau PMI setempat terlebih dahulu.
        </p>
      </footer>
    </div>
  );
}
