import type { Metadata } from "next";
import { HospitalSearch } from "@/components/hospitals/hospital-search";
import { mapTiles } from "@/lib/server/env";

export const metadata: Metadata = { title: "Rumah sakit" };

export default function HospitalsPage() {
  return (
    <div className="grid gap-6">
      <h1 className="text-2xl font-bold">Rumah sakit</h1>
      <HospitalSearch tiles={mapTiles()} />
    </div>
  );
}
