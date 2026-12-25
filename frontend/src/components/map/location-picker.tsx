"use client";

import { LocateFixed } from "lucide-react";
import dynamic from "next/dynamic";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import type { MapTiles, Position } from "./leaflet-map";

const LeafletMap = dynamic(() => import("./leaflet-map"), {
  ssr: false,
  loading: () => <Skeleton className="h-72" />,
});

type LocationPickerProps = {
  tiles: MapTiles;
  value: Position | null;
  onChange: (position: Position) => void;
};

export function LocationPicker({ tiles, value, onChange }: LocationPickerProps) {
  const [state, setState] = useState<"idle" | "locating" | "failed">("idle");

  function locate() {
    if (!navigator.geolocation) {
      setState("failed");
      return;
    }

    setState("locating");
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setState("idle");
        onChange({ latitude: Number(coords.latitude.toFixed(6)), longitude: Number(coords.longitude.toFixed(6)) });
      },
      () => setState("failed"),
      { timeout: 10_000 },
    );
  }

  return (
    <div className="grid gap-2">
      <div className="overflow-hidden rounded-control border border-line">
        <LeafletMap tiles={tiles} marker={value} onPick={onChange} />
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <Button variant="secondary" onClick={locate} disabled={state === "locating"}>
          <LocateFixed aria-hidden size={16} strokeWidth={1.5} />
          {state === "locating" ? "Mencari lokasi..." : "Pakai lokasi saya"}
        </Button>
        {state === "failed" ? (
          <p role="status" className="text-warning">
            Lokasi tidak bisa dibaca. Klik peta untuk memilih.
          </p>
        ) : null}
      </div>
    </div>
  );
}
