"use client";

import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { useEffect, useRef } from "react";

export type MapTiles = { url: string; attribution: string };
export type Position = { latitude: number; longitude: number };

type LeafletMapProps = {
  tiles: MapTiles;
  marker: Position | null;
  onPick: (position: Position) => void;
};

const INDONESIA: L.LatLngTuple = [-2.5, 118];

const pin = L.divIcon({
  className: "",
  iconSize: [20, 20],
  iconAnchor: [10, 10],
  html: '<span class="block size-5 rounded-full border-4 border-surface bg-ink outline outline-ink"></span>',
});

/** Load it with `next/dynamic` and `ssr: false`: Leaflet needs a browser. */
export default function LeafletMap({ tiles, marker, onPick }: LeafletMapProps) {
  const container = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const pinned = useRef<L.Marker | null>(null);
  const handlePick = useRef(onPick);

  useEffect(() => {
    handlePick.current = onPick;
  }, [onPick]);

  useEffect(() => {
    if (!container.current) {
      return;
    }

    const instance = L.map(container.current, { center: INDONESIA, zoom: 4 });
    L.tileLayer(tiles.url, { attribution: tiles.attribution, maxZoom: 19 }).addTo(instance);
    instance.on("click", ({ latlng }: L.LeafletMouseEvent) => {
      const { lat, lng } = latlng.wrap();
      handlePick.current({ latitude: Number(lat.toFixed(6)), longitude: Number(lng.toFixed(6)) });
    });
    map.current = instance;

    return () => {
      instance.remove();
      map.current = null;
      pinned.current = null;
    };
  }, [tiles.url, tiles.attribution]);

  const latitude = marker?.latitude;
  const longitude = marker?.longitude;

  useEffect(() => {
    const instance = map.current;
    if (!instance) {
      return;
    }

    pinned.current?.remove();
    pinned.current = null;
    if (latitude === undefined || longitude === undefined) {
      return;
    }

    const point: L.LatLngTuple = [latitude, longitude];
    pinned.current = L.marker(point, { icon: pin, keyboard: false, interactive: false }).addTo(instance);
    if (!instance.getBounds().contains(point) || instance.getZoom() < 10) {
      instance.setView(point, Math.max(instance.getZoom(), 13), { animate: false });
    }
  }, [latitude, longitude, tiles.url, tiles.attribution]);

  return <div ref={container} role="application" aria-label="Peta lokasi pendonor" className="isolate h-72 w-full" />;
}
