import type { Metadata } from "next";
import { DonorProfileSummary } from "@/components/donor/donor-profile-summary";

export const metadata: Metadata = { title: "Dashboard" };

export default function DashboardPage() {
  return (
    <div className="grid gap-6">
      <h1 className="text-2xl font-bold">Dashboard</h1>
      <DonorProfileSummary />
    </div>
  );
}
