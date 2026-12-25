"use client";

import L from "leaflet";
import { useEffect, useRef } from "react";
import type { LatLng } from "@/lib/route";
import { LABEL_CLASS, createMap, pinIcon, type MapTiles, type Position } from "./leaflet-map";

type RouteMapProps = {
  tiles: MapTiles;
  /** Must keep the same reference between renders, or the map is drawn again. */
  lines: LatLng[][];
  hospital: Position;
};

/** Load it with `next/dynamic` and `ssr: false`: Leaflet needs a browser. */
export default function RouteMap({ tiles, lines, hospital }: RouteMapProps) {
  const container = useRef<HTMLDivElement>(null);
  const { url, attribution } = tiles;
  const { latitude, longitude } = hospital;

  useEffect(() => {
    if (!container.current) {
      return;
    }

    const map = createMap(container.current, { url, attribution });
    const destination: LatLng = [latitude, longitude];
    const bounds = L.latLngBounds([destination]);

    // The color is the ink token. Leaflet writes it to an SVG attribute.
    const route = L.polyline(lines, { color: "#18181b", weight: 4, interactive: false }).addTo(map);
    if (lines.length > 0) {
      bounds.extend(route.getBounds());
    }

    const start = lines[0]?.[0];
    if (start) {
      addPin(map, start, "hollow", "Lokasi Anda");
    }
    addPin(map, destination, "solid", "Rumah sakit");
    map.fitBounds(bounds, { padding: [48, 48], maxZoom: 16, animate: false });

    return () => {
      map.remove();
    };
  }, [url, attribution, lines, latitude, longitude]);

  return (
    <div ref={container} role="application" aria-label="Peta rute ke rumah sakit" className="isolate h-72 w-full sm:h-96" />
  );
}

function addPin(map: L.Map, point: LatLng, kind: "solid" | "hollow", label: string) {
  L.marker(point, { icon: pinIcon(kind), keyboard: false, interactive: false })
    .bindTooltip(label, { permanent: true, direction: "top", offset: [0, -10], className: LABEL_CLASS })
    .addTo(map);
}
