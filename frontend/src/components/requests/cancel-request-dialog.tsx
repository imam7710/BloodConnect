"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ConfirmDialog, ConfirmDialogCancel } from "@/components/ui/dialog";
import { ErrorBanner } from "@/components/ui/error-banner";
import { useCancelBloodRequest } from "@/lib/api/blood-requests";
import { errorMessage } from "@/lib/api/errors";

export function CancelRequestDialog({ id }: { id: string }) {
  const [open, setOpen] = useState(false);
  const cancel = useCancelBloodRequest(id);

  return (
    <ConfirmDialog
      open={open}
      onOpenChange={(next) => {
        cancel.reset();
        setOpen(next);
      }}
      trigger={<Button variant="secondary">Batalkan permintaan</Button>}
      title="Batalkan permintaan ini?"
      description="Pencarian pendonor berhenti dan permintaan tidak bisa diaktifkan lagi. Pendonor yang sudah menerima tidak diberi tahu secara otomatis."
    >
      {cancel.error ? (
        <ErrorBanner
          message={errorMessage(cancel.error, { 404: "Permintaan ini sudah selesai atau sudah dibatalkan." })}
        />
      ) : null}
      <div className="flex flex-wrap justify-end gap-3">
        <ConfirmDialogCancel asChild>
          <Button variant="secondary">Kembali</Button>
        </ConfirmDialogCancel>
        <Button
          disabled={cancel.isPending}
          onClick={() => cancel.mutate(undefined, { onSuccess: () => setOpen(false) })}
        >
          {cancel.isPending ? "Membatalkan..." : "Ya, batalkan"}
        </Button>
      </div>
    </ConfirmDialog>
  );
}
