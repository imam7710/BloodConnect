import type { Metadata } from "next";
import { DonationTable } from "@/components/donations/donation-table";

export const metadata: Metadata = { title: "Donasi" };

export default function DonationsPage() {
  return (
    <div className="grid gap-6">
      <div className="grid gap-1">
        <h1 className="text-2xl font-bold">Donasi</h1>
        <p className="max-w-[65ch] text-muted">
          Donasi untuk permintaan darah yang Anda buat. Donasi tercatat otomatis saat pendonor menerima undangan.
        </p>
      </div>
      <DonationTable />
    </div>
  );
}
