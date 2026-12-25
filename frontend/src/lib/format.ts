const dateFormat = new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", year: "numeric" });

const dateTimeFormat = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

const distanceFormat = new Intl.NumberFormat("id-ID", { maximumFractionDigits: 1 });

export function formatDate(iso: string): string {
  return dateFormat.format(new Date(iso));
}

export function formatDateTime(iso: string): string {
  return dateTimeFormat.format(new Date(iso));
}

/** Travel times are estimates, so anything under a minute counts as one. */
export function formatDuration(seconds: number): string {
  const total = Math.max(1, Math.round(seconds / 60));
  const hours = Math.floor(total / 60);
  const minutes = total % 60;

  return [hours > 0 ? `${hours} jam` : "", minutes > 0 ? `${minutes} menit` : ""].filter(Boolean).join(" ");
}

export function formatDistance(km: number): string {
  return `${distanceFormat.format(km)} km`;
}
