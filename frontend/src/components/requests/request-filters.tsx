import { Select } from "@/components/ui/select";
import { REQUEST_STATUS } from "@/components/ui/status-badge";
import { BLOOD_TYPES } from "@/lib/blood-types";

export type RequestFilterValues = { status: string; bloodType: string };

type RequestFiltersProps = {
  values: RequestFilterValues;
  onChange: (values: RequestFilterValues) => void;
};

export function RequestFilters({ values, onChange }: RequestFiltersProps) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:flex">
      <div className="sm:w-44">
        <Select
          aria-label="Saring berdasarkan status"
          value={values.status}
          onChange={(event) => onChange({ ...values, status: event.target.value })}
        >
          <option value="">Semua status</option>
          {Object.entries(REQUEST_STATUS).map(([status, { label }]) => (
            <option key={status} value={status}>
              {label}
            </option>
          ))}
        </Select>
      </div>
      <div className="sm:w-44">
        <Select
          aria-label="Saring berdasarkan golongan darah"
          value={values.bloodType}
          onChange={(event) => onChange({ ...values, bloodType: event.target.value })}
        >
          <option value="">Semua golongan</option>
          {BLOOD_TYPES.map((type) => (
            <option key={type}>{type}</option>
          ))}
        </Select>
      </div>
    </div>
  );
}
