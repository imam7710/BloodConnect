"use client";

import { Switch } from "@/components/ui/switch";
import { useUpdateDonorProfile } from "@/lib/api/donor-profile";
import { errorMessage } from "@/lib/api/errors";

export function AvailabilityToggle({ available }: { available: boolean }) {
  const update = useUpdateDonorProfile();

  return (
    <div className="grid justify-items-start gap-1 sm:justify-items-end">
      <div className="flex items-center gap-3">
        <label htmlFor="is-available" className="font-semibold">
          {available ? "Bersedia donor" : "Tidak tersedia"}
        </label>
        <Switch
          id="is-available"
          checked={available}
          disabled={update.isPending}
          onCheckedChange={(checked) => update.mutate({ is_available: checked })}
        />
      </div>
      {update.error ? (
        <p role="alert" className="text-warning">
          {errorMessage(update.error)}
        </p>
      ) : null}
    </div>
  );
}
