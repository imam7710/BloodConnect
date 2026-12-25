"use client";

import { useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import type { Hospital } from "@/lib/api/types";

type HospitalListProps = {
  hospitals: Hospital[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  onClearFilter: () => void;
};

export function HospitalList({ hospitals, selectedId, onSelect, onClearFilter }: HospitalListProps) {
  const list = useRef<HTMLUListElement>(null);

  // Brings the row into view after a click on the map. Scrolls the list only, not the page.
  useEffect(() => {
    const row = list.current?.querySelector<HTMLElement>('[aria-pressed="true"]')?.parentElement;
    if (!list.current || !row) {
      return;
    }

    const { top, bottom } = list.current.getBoundingClientRect();
    const position = row.getBoundingClientRect();
    if (position.top < top) {
      list.current.scrollTop -= top - position.top;
    } else if (position.bottom > bottom) {
      list.current.scrollTop += position.bottom - bottom;
    }
  }, [selectedId]);

  if (hospitals.length === 0) {
    return (
      <div className="rounded-control border border-line bg-surface">
        <EmptyState
          title="Tidak ada yang cocok dengan saringan"
          description="Coba kata lain, atau tampilkan semua hasil di kota ini."
          action={
            <Button variant="secondary" onClick={onClearFilter}>
              Hapus saringan
            </Button>
          }
        />
      </div>
    );
  }

  return (
    <ul
      ref={list}
      className="divide-y divide-line overflow-y-auto rounded-control border border-line bg-surface lg:max-h-[calc(100dvh-20rem)] lg:min-h-64"
    >
      {hospitals.map((hospital) => (
        <li key={hospital.external_id}>
          <button
            type="button"
            aria-pressed={hospital.external_id === selectedId}
            onClick={() => onSelect(hospital.external_id)}
            className="block w-full px-5 py-3 text-left -outline-offset-2 hover:bg-canvas aria-pressed:bg-neutral-tint"
          >
            <span className="block font-semibold">{hospital.name}</span>
            <span className="block text-muted">{hospital.address}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}
