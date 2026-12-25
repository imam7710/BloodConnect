import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { Sidebar } from "@/components/layout/sidebar";
import { Topbar } from "@/components/layout/topbar";
import { SESSION_COOKIE, readSession } from "@/lib/server/session";

export default async function WorkspaceLayout({ children }: { children: ReactNode }) {
  const session = readSession((await cookies()).get(SESSION_COOKIE)?.value);
  if (!session) {
    redirect("/login");
  }

  return (
    <div className="flex min-h-dvh">
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar email={session.email} />
        <main className="w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-8">{children}</main>
      </div>
    </div>
  );
}
