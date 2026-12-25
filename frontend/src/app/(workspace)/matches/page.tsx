import type { Metadata } from "next";
import { InvitationList } from "@/components/matches/invitation-list";
import { mapTiles } from "@/lib/server/env";

export const metadata: Metadata = { title: "Undangan donor" };

export default function MatchesPage() {
  return (
    <div className="grid gap-6">
      <h1 className="text-2xl font-bold">Undangan donor</h1>
      <InvitationList tiles={mapTiles()} />
    </div>
  );
}
