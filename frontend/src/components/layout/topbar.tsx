"use client";

import { LogOut } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { authRequest } from "@/lib/api/client";
import { MobileNav } from "./mobile-nav";

export function Topbar({ email }: { email: string }) {
  const [state, setState] = useState<"idle" | "pending" | "failed">("idle");

  async function logout() {
    setState("pending");
    try {
      await authRequest("logout");
      // A full page load also drops every cached API answer of this user.
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      window.location.assign("/");
    } catch {
      setState("failed");
    }
  }

  return (
    <header className="sticky top-0 z-900 flex h-14 items-center gap-3 border-b border-line bg-surface px-4 sm:px-6">
      <MobileNav />
      <div className="ml-auto flex min-w-0 items-center gap-2">
        {state === "failed" ? (
          <p role="alert" className="text-warning">
            Gagal keluar, coba lagi.
          </p>
        ) : (
          <p className="truncate text-muted" title={email}>
            {email}
          </p>
        )}
        <Button variant="quiet" onClick={logout} disabled={state === "pending"}>
          <LogOut aria-hidden size={18} strokeWidth={1.5} />
          Keluar
        </Button>
      </div>
    </header>
  );
}
