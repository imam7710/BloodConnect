import { Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { RequestTable } from "@/components/requests/request-table";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "Permintaan darah" };

export default function RequestsPage() {
  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Permintaan darah</h1>
        <Button asChild>
          <Link href="/requests/new">
            <Plus aria-hidden size={16} strokeWidth={1.5} />
            Buat permintaan
          </Link>
        </Button>
      </div>
      <RequestTable />
    </div>
  );
}
