import { Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { ActiveRequests } from "@/components/dashboard/active-requests";
import { PendingInvitations } from "@/components/dashboard/pending-invitations";
import { DonorProfileSummary } from "@/components/donor/donor-profile-summary";
import { Button } from "@/components/ui/button";
import { mapTiles } from "@/lib/server/env";

export const metadata: Metadata = { title: "Dashboard" };

export default function DashboardPage() {
  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Dashboard</h1>
        <Button asChild>
          <Link href="/requests/new">
            <Plus aria-hidden size={16} strokeWidth={1.5} />
            Buat permintaan
          </Link>
        </Button>
      </div>
      <DonorProfileSummary tiles={mapTiles()} />
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <ActiveRequests />
        <PendingInvitations />
      </div>
    </div>
  );
}
