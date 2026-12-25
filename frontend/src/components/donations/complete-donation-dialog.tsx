"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ConfirmDialog, ConfirmDialogCancel } from "@/components/ui/dialog";
import { ErrorBanner } from "@/components/ui/error-banner";
import { useCompleteDonation } from "@/lib/api/donations";
import { errorMessage } from "@/lib/api/errors";

export function CompleteDonationDialog({ id, donorLabel }: { id: string; donorLabel: string }) {
  const [open, setOpen] = useState(false);
  const complete = useCompleteDonation(id);

  return (
    <ConfirmDialog
      open={open}
      onOpenChange={(next) => {
        complete.reset();
        setOpen(next);
      }}
      trigger={
        <Button variant="secondary" aria-label={`Konfirmasi donasi dari pendonor ${donorLabel}`}>
          Konfirmasi
        </Button>
      }
      title="Donasi ini sudah dilakukan?"
      description={`Konfirmasi hanya jika pendonor ${donorLabel} sudah mendonorkan darah. Konfirmasi tidak bisa dibatalkan, dan permintaan selesai setelah semua donasi yang dibutuhkan dikonfirmasi.`}
    >
      {complete.error ? (
        <ErrorBanner
          message={errorMessage(complete.error, {
            400: "Donasi ini sudah dikonfirmasi, atau permintaannya sudah dibatalkan.",
          })}
        />
      ) : null}
      <div className="flex flex-wrap justify-end gap-3">
        <ConfirmDialogCancel asChild>
          <Button variant="secondary">Kembali</Button>
        </ConfirmDialogCancel>
        <Button
          disabled={complete.isPending}
          onClick={() => complete.mutate(undefined, { onSuccess: () => setOpen(false) })}
        >
          {complete.isPending ? "Mengonfirmasi..." : "Ya, sudah dilakukan"}
        </Button>
      </div>
    </ConfirmDialog>
  );
}
