export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

/** Reads `{ "error": { "code", "message", "details" } }`, the format both services use. */
export function toApiError(status: number, body: unknown): ApiError {
  const error = (body as { error?: { code?: unknown; message?: unknown } } | null)?.error;

  return new ApiError(
    status,
    typeof error?.code === "string" ? error.code : "UNKNOWN",
    typeof error?.message === "string" ? error.message : `request failed with status ${status}`,
  );
}

const MESSAGES: Record<number, string> = {
  0: "Tidak bisa terhubung ke server. Periksa koneksi internet Anda.",
  400: "Data yang dikirim tidak valid. Periksa kembali isian Anda.",
  401: "Sesi Anda sudah berakhir. Silakan masuk lagi.",
  403: "Anda tidak punya akses ke data ini.",
  404: "Data tidak ditemukan.",
  422: "Data yang dikirim tidak valid. Periksa kembali isian Anda.",
  429: "Terlalu banyak percobaan. Tunggu sebentar, lalu coba lagi.",
  502: "Layanan sedang tidak tersedia. Coba lagi beberapa saat lagi.",
  503: "Layanan sedang tidak tersedia. Coba lagi beberapa saat lagi.",
  504: "Server terlalu lama merespons. Coba lagi.",
};

/** The services answer in English, so messages are chosen by status. Pages can override them. */
export function errorMessage(error: unknown, overrides: Record<number, string> = {}): string {
  const status = error instanceof ApiError ? error.status : -1;
  return overrides[status] ?? MESSAGES[status] ?? "Terjadi kesalahan di server. Coba lagi.";
}
