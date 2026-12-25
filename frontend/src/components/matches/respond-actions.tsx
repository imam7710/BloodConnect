"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ConfirmDialog, ConfirmDialogCancel } from "@/components/ui/dialog";
import { ErrorBanner } from "@/components/ui/error-banner";
import { useRespondToInvitation } from "@/lib/api/donor-matches";
import { errorMessage } from "@/lib/api/errors";

type RespondActionsProps = {
  matchId: string;
  hospitalName: string;
};

/** Neither answer can be changed later, so both ask first. */
export function RespondActions({ matchId, hospitalName }: RespondActionsProps) {
  return (
    <>
      <AnswerDialog
        matchId={matchId}
        answer="accept"
        label="Terima"
        pendingLabel="Menerima..."
        confirmLabel="Ya, saya bersedia"
        title="Terima undangan ini?"
        description={`Pemohon akan mengandalkan Anda untuk donor di ${hospitalName}. Jawaban ini tidak bisa diubah.`}
      />
      <AnswerDialog
        matchId={matchId}
        answer="decline"
        label="Tolak"
        pendingLabel="Menolak..."
        confirmLabel="Ya, tolak"
        title="Tolak undangan ini?"
        description="Pemohon bisa mengundang pendonor lain. Jawaban ini tidak bisa diubah."
      />
    </>
  );
}

const ERRORS = {
  accept: {
    400: "Undangan ini tidak bisa diterima lagi. Jumlah pendonor sudah cukup, atau permintaannya sudah ditutup.",
    502: "Undangan belum diterima karena rute ke rumah sakit tidak bisa dihitung. Coba lagi beberapa saat lagi.",
  },
  decline: {
    400: "Undangan ini sudah dijawab.",
  },
};

type AnswerDialogProps = {
  matchId: string;
  answer: "accept" | "decline";
  label: string;
  pendingLabel: string;
  confirmLabel: string;
  title: string;
  description: string;
};

function AnswerDialog({ matchId, answer, label, pendingLabel, confirmLabel, title, description }: AnswerDialogProps) {
  const [open, setOpen] = useState(false);
  const respond = useRespondToInvitation(matchId);

  return (
    <ConfirmDialog
      open={open}
      onOpenChange={(next) => {
        respond.reset();
        setOpen(next);
      }}
      trigger={<Button variant={answer === "accept" ? "primary" : "secondary"}>{label}</Button>}
      title={title}
      description={description}
    >
      {respond.error ? <ErrorBanner message={errorMessage(respond.error, ERRORS[answer])} /> : null}
      <div className="flex flex-wrap justify-end gap-3">
        <ConfirmDialogCancel asChild>
          <Button variant="secondary">Kembali</Button>
        </ConfirmDialogCancel>
        <Button
          disabled={respond.isPending}
          onClick={() => respond.mutate(answer, { onSuccess: () => setOpen(false) })}
        >
          {respond.isPending ? pendingLabel : confirmLabel}
        </Button>
      </div>
    </ConfirmDialog>
  );
}
