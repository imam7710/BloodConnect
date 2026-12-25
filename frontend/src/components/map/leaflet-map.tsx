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

const PINS = {
  solid: "size-5 border-4 border-surface bg-ink outline outline-ink",
  hollow: "size-5 border-4 border-ink bg-surface outline outline-surface",
  small: "size-3.5 border-2 border-surface bg-muted outline outline-muted",
};

export function pinIcon(kind: keyof typeof PINS): L.DivIcon {
  const size = kind === "small" ? 14 : 20;

  return L.divIcon({
    className: "",
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    html: `<span class="block rounded-full ${PINS[kind]}"></span>`,
  });
}

/** Leaflet's own label has a shadow and a different font. */
export const LABEL_CLASS =
  "rounded-control! border-line! px-2! py-1! font-sans! text-xs! font-semibold! text-ink! shadow-none!";

export function createMap(container: HTMLElement, tiles: MapTiles): L.Map {
  const map = L.map(container, { center: INDONESIA, zoom: 4 });
  L.tileLayer(tiles.url, { attribution: tiles.attribution, maxZoom: 19 }).addTo(map);
  return map;
}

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

    const instance = createMap(container.current, { url: tiles.url, attribution: tiles.attribution });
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
    pinned.current = L.marker(point, { icon: pinIcon("solid"), keyboard: false, interactive: false }).addTo(instance);
    if (!instance.getBounds().contains(point) || instance.getZoom() < 10) {
      instance.setView(point, Math.max(instance.getZoom(), 13), { animate: false });
    }
  }, [latitude, longitude, tiles.url, tiles.attribution]);

  return <div ref={container} role="application" aria-label="Peta lokasi pendonor" className="isolate h-72 w-full" />;
}
