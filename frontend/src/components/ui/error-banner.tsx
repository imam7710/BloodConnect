import { CircleAlert } from "lucide-react";
import { Button } from "./button";

type ErrorBannerProps = {
  message: string;
  onRetry?: () => void;
};

export function ErrorBanner({ message, onRetry }: ErrorBannerProps) {
  return (
    <div
      role="alert"
      className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-control border border-warning bg-warning-tint px-4 py-3"
    >
      <CircleAlert aria-hidden size={18} strokeWidth={1.5} className="shrink-0 text-warning" />
      <p className="min-w-0 flex-1 basis-48">{message}</p>
      {onRetry ? (
        <Button variant="secondary" onClick={onRetry}>
          Coba lagi
        </Button>
      ) : null}
    </div>
  );
}
