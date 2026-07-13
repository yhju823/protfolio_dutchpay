import { formatNumberInput, parseNumber } from "@/lib/format";

interface NumberInputProps {
  value: number;
  onChange: (value: number) => void;
  label?: string;
  suffix?: string;
  className?: string;
  placeholder?: string;
  ariaLabel?: string;
}

export function NumberInput({ value, onChange, label, suffix, className = "", placeholder, ariaLabel }: NumberInputProps) {
  return (
    <label className={`block ${className}`}>
      {label ? <span className="mb-2 block text-xs font-semibold text-[color:var(--ink-dim)]">{label}</span> : null}
      <div className="display-font flex items-center border-b border-dashed border-[color:var(--line)] px-1">
        <input
          className="focus-ring min-h-11 w-full bg-transparent py-2 text-right text-[color:var(--ink)] outline-none placeholder:font-sans placeholder:text-[color:var(--ink-dim)]"
          inputMode="numeric"
          aria-label={ariaLabel}
          value={formatNumberInput(value)}
          placeholder={placeholder}
          onChange={(event) => onChange(parseNumber(event.target.value))}
        />
        {suffix ? <span className="ml-2 text-sm text-[color:var(--ink-dim)]">{suffix}</span> : null}
      </div>
    </label>
  );
}
