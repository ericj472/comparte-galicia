import { GALICIA_MUNICIPALITIES } from "@/lib/galicia";
import { fieldClass } from "@/components/button";

export function MunicipalitySelect({
  label,
  value,
  onChange,
  allowAny,
  anyLabel,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  allowAny?: boolean;
  anyLabel?: string;
}) {
  return (
    <label className="block text-sm font-medium">
      {label}
      <select className={`${fieldClass} h-12`} value={value} onChange={(event) => onChange(event.target.value)}>
        {allowAny && <option value="">{anyLabel ?? "Cualquiera"}</option>}
        {GALICIA_MUNICIPALITIES.map((name) => (
          <option key={name} value={name}>
            {name}
          </option>
        ))}
      </select>
    </label>
  );
}
