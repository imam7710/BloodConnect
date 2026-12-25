import type { MatchStatus, RequestStatus } from "@/lib/api/types";
import type { DonationRow } from "@/lib/donation-rows";
import type { InvitationStatus } from "@/lib/invitation-status";

const TONES = {
  success: "bg-success-tint text-success",
  warning: "bg-warning-tint text-warning",
  neutral: "bg-neutral-tint text-neutral",
  outline: "border border-crimson text-crimson",
  urgent: "bg-crimson text-surface",
};

type Appearance = { label: string; tone: keyof typeof TONES };

export const REQUEST_STATUS: Record<RequestStatus, Appearance> = {
  pending: { label: "Menunggu", tone: "warning" },
  completed: { label: "Selesai", tone: "success" },
  cancelled: { label: "Dibatalkan", tone: "neutral" },
};

const MATCH_STATUS: Record<MatchStatus, Appearance> = {
  matched: { label: "Belum diundang", tone: "neutral" },
  invited: { label: "Diundang", tone: "warning" },
  accepted: { label: "Menerima", tone: "success" },
  declined: { label: "Menolak", tone: "neutral" },
};

const INVITATION_STATUS: Record<InvitationStatus, Appearance> = {
  open: { label: "Perlu jawaban", tone: "warning" },
  accepted: { label: "Anda terima", tone: "success" },
  declined: { label: "Anda tolak", tone: "neutral" },
  closed: { label: "Ditutup", tone: "neutral" },
};

const DONATION_STATUS: Record<DonationRow["status"], Appearance> = {
  pending: { label: "Menunggu donasi", tone: "warning" },
  completed: { label: "Selesai", tone: "success" },
  cancelled: { label: "Permintaan dibatalkan", tone: "neutral" },
};

export const URGENCY: Record<string, Appearance> = {
  normal: { label: "Normal", tone: "neutral" },
  urgent: { label: "Mendesak", tone: "outline" },
  critical: { label: "Kritis", tone: "urgent" },
};

function Badge({ label, tone }: Appearance) {
  return (
    <span
      className={`inline-flex h-6 items-center rounded-control px-2 text-xs font-semibold whitespace-nowrap ${TONES[tone]}`}
    >
      {label}
    </span>
  );
}

/** Falls back to the raw value, because the backend does not restrict what it stores. */
export function RequestStatusBadge({ status }: { status: RequestStatus }) {
  return <Badge {...(REQUEST_STATUS[status] ?? { label: status, tone: "neutral" })} />;
}

export function MatchStatusBadge({ status }: { status: MatchStatus }) {
  return <Badge {...(MATCH_STATUS[status] ?? { label: status, tone: "neutral" })} />;
}

export function InvitationStatusBadge({ status }: { status: InvitationStatus }) {
  return <Badge {...INVITATION_STATUS[status]} />;
}

export function DonationStatusBadge({ status }: { status: DonationRow["status"] }) {
  return <Badge {...(DONATION_STATUS[status] ?? { label: status, tone: "neutral" })} />;
}

export function UrgencyBadge({ urgency }: { urgency: string }) {
  return <Badge {...(URGENCY[urgency] ?? { label: urgency, tone: "neutral" })} />;
}
