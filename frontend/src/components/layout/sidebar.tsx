"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { NAV_ITEMS } from "./nav-items";

export function NavLinks({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();

  return (
    <ul className="grid gap-1">
      {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
        const active = pathname === href || pathname.startsWith(`${href}/`);

        return (
          <li key={href}>
            <Link
              href={href}
              onClick={onNavigate}
              aria-current={active ? "page" : undefined}
              className="flex h-10 items-center gap-3 rounded-control px-3 text-muted hover:text-ink aria-[current=page]:bg-neutral-tint aria-[current=page]:font-semibold aria-[current=page]:text-ink"
            >
              <Icon aria-hidden size={18} strokeWidth={1.5} />
              {label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

export function Sidebar() {
  return (
    <aside className="sticky top-0 hidden h-dvh w-56 shrink-0 flex-col border-r border-line bg-surface lg:flex">
      <div className="flex h-14 items-center border-b border-line px-6">
        <Link href="/dashboard" className="text-base font-bold tracking-tight">
          BloodConnect
        </Link>
      </div>
      <nav aria-label="Menu utama" className="p-3">
        <NavLinks />
      </nav>
    </aside>
  );
}
