"use client";

import L from "leaflet";
import { useEffect, useRef } from "react";
import type { Hospital } from "@/lib/api/types";
import { LABEL_CLASS, createMap, pinIcon, type MapTiles } from "./leaflet-map";

type HospitalMapProps = {
  tiles: MapTiles;
  /** Must keep the same reference between renders, or the markers are drawn again. */
  hospitals: Hospital[];
  selectedId: string | null;
  onSelect: (id: string) => void;
};

/** Load it with `next/dynamic` and `ssr: false`: Leaflet needs a browser. */
export default function HospitalMap({ tiles, hospitals, selectedId, onSelect }: HospitalMapProps) {
  const container = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const handleSelect = useRef(onSelect);
  const { url, attribution } = tiles;

  useEffect(() => {
    handleSelect.current = onSelect;
  }, [onSelect]);

  useEffect(() => {
    if (!container.current) {
      return;
    }

    const instance = createMap(container.current, { url, attribution });
    map.current = instance;

    return () => {
      instance.remove();
      map.current = null;
    };
  }, [url, attribution]);

  useEffect(() => {
    const instance = map.current;
    if (!instance || hospitals.length === 0) {
      return;
    }

    const bounds = L.latLngBounds(hospitals.map((hospital) => [hospital.latitude, hospital.longitude]));
    instance.fitBounds(bounds, { padding: [32, 32], maxZoom: 15, animate: false });
  }, [hospitals, url, attribution]);

  useEffect(() => {
    const instance = map.current;
    if (!instance) {
      return;
    }

    const layer = L.layerGroup().addTo(instance);
    for (const hospital of hospitals) {
      const isSelected = hospital.external_id === selectedId;
      const point: L.LatLngTuple = [hospital.latitude, hospital.longitude];
      // Names come from OpenStreetMap, and Leaflet reads a plain string as HTML.
      const label = document.createElement("span");
      label.textContent = hospital.name;

      // The list next to the map offers the same choice to keyboard users.
      L.marker(point, {
        icon: pinIcon(isSelected ? "solid" : "small"),
        keyboard: false,
        zIndexOffset: isSelected ? 1000 : 0,
      })
        .bindTooltip(label, {
          permanent: isSelected,
          direction: "top",
          offset: [0, isSelected ? -10 : -7],
          className: LABEL_CLASS,
        })
        .on("click", () => handleSelect.current(hospital.external_id))
        .addTo(layer);

      if (isSelected && !instance.getBounds().contains(point)) {
        instance.panTo(point, { animate: false });
      }
    }

    return () => {
      layer.remove();
    };
  }, [hospitals, selectedId, url, attribution]);

  return (
    <div
      ref={container}
      role="application"
      aria-label="Peta rumah sakit"
      className="isolate h-72 w-full lg:h-[calc(100dvh-13rem)] lg:min-h-96"
    />
  );
}
