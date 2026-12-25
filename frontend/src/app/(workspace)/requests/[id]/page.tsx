import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { RequestDetail } from "@/components/requests/request-detail";

export const metadata: Metadata = { title: "Detail permintaan" };

export default async function RequestDetailPage({ params }: PageProps<"/requests/[id]">) {
  const { id } = await params;

  return (
    <div className="grid gap-6">
      <Link href="/requests" className="inline-flex items-center gap-2 justify-self-start text-muted hover:text-ink">
        <ArrowLeft aria-hidden size={16} strokeWidth={1.5} />
        Semua permintaan
      </Link>
      <RequestDetail id={id} />
    </div>
  );
}
