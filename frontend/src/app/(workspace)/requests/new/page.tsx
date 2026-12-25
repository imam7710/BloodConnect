import type { Metadata } from "next";
import { RequestForm } from "@/components/requests/request-form";

export const metadata: Metadata = { title: "Buat permintaan darah" };

export default function NewRequestPage() {
  return (
    <div className="grid max-w-2xl gap-6">
      <div className="grid gap-1">
        <h1 className="text-2xl font-bold">Buat permintaan darah</h1>
        <p className="text-muted">
          Pendonor dicari berdasarkan golongan darah dan kota rumah sakit. Anda memilih sendiri siapa yang diundang.
        </p>
      </div>
      <RequestForm />
    </div>
  );
}
