import type Decimal from "decimal.js";

const cad = new Intl.NumberFormat("en-CA", { style: "currency", currency: "CAD" });
const units = new Intl.NumberFormat("en-CA", { maximumFractionDigits: 4 });

/** Amounts follow Wealthfolio's "hide balances" switch. */
export const money = (value: Decimal, hidden: boolean) =>
  hidden ? "•••" : cad.format(value.toDecimalPlaces(2).toNumber() || 0);
export const count = (value: Decimal, hidden: boolean) => (hidden ? "•••" : units.format(value.toNumber()));
export const tone = (value: Decimal) => (value.isNegative() && !value.isZero() ? "text-destructive" : "text-success");

export function Picker<T extends string>({ label, value, options, onChange }: {
  label: string; value: T; options: { value: T; label: string }[]; onChange: (value: T) => void;
}) {
  return (
    <label className="flex flex-col gap-1 text-xs">
      <span className="text-muted-foreground">{label}</span>
      <select
        className="border-input bg-background text-foreground h-10 rounded-md border px-3 text-sm"
        value={value}
        onChange={(e) => onChange(e.target.value as T)}
      >
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </label>
  );
}
