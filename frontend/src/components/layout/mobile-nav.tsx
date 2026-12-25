"use client";

import { Menu, X } from "lucide-react";
import { Dialog } from "radix-ui";
import { useState } from "react";
import { NavLinks } from "./sidebar";

export function MobileNav() {
  const [open, setOpen] = useState(false);

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger
        aria-label="Buka menu"
        className="-ml-2 grid size-10 place-items-center rounded-control hover:bg-neutral-tint lg:hidden"
      >
        <Menu aria-hidden size={20} strokeWidth={1.5} />
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-1000 bg-ink/40 lg:hidden" />
        <Dialog.Content
          aria-describedby={undefined}
          className="fixed inset-y-0 left-0 z-1001 w-72 max-w-[85vw] border-r border-line bg-surface lg:hidden"
        >
          <div className="flex h-14 items-center justify-between border-b border-line pr-2 pl-6">
            <Dialog.Title className="text-base font-bold">BloodConnect</Dialog.Title>
            <Dialog.Close
              aria-label="Tutup menu"
              className="grid size-10 place-items-center rounded-control hover:bg-neutral-tint"
            >
              <X aria-hidden size={20} strokeWidth={1.5} />
            </Dialog.Close>
          </div>
          <nav aria-label="Menu utama" className="p-3">
            <NavLinks onNavigate={() => setOpen(false)} />
          </nav>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
