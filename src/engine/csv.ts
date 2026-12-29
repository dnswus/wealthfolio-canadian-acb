import type { Disposition } from "./types";

const cell = (value: string | number | null): string => {
  let text = value === null ? "" : String(value);
  // Keep spreadsheets from running text as a formula; plain numbers are left alone.
  if (/^[=+\-@\t\r]/.test(text) && !/^-?\d+(\.\d+)?$/.test(text)) text = `'${text}`;
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
};
const table = (rows: (string | number | null)[][]) =>
  "\uFEFF" + rows.map((row) => row.map(cell).join(",")).join("\r\n") + "\r\n";

/** The columns of Schedule 3's table for shares and fund units. */
export function schedule3Csv(rows: Disposition[]): string {
  return table([
    ["Number", "Name", "Year of acquisition", "Proceeds of disposition", "Adjusted cost base", "Outlays and expenses", "Gain (or loss)"],
    ...rows.map((d) => {
      // Rounded parts must add up, so a denied loss lowers the cost that is claimed.
      const proceeds = d.proceeds.toDecimalPlaces(2);
      const outlays = d.outlays.toDecimalPlaces(2);
      const gain = d.gain.toDecimalPlaces(2);
      return [
        d.units.toDecimalPlaces(6).toString(),
        `${d.name} (${d.symbol})`,
        d.yearAcquired,
        proceeds.toFixed(2),
        proceeds.minus(outlays).minus(gain).toFixed(2),
        outlays.toFixed(2),
        gain.toFixed(2),
      ];
    }),
  ]);
}

/** Every figure behind each sale, for your own records. */
export function detailCsv(rows: Disposition[]): string {
  return table([
    ["Date", "Owner", "Account", "Symbol", "Name", "Kind", "Units", "Currency", "Rate to CAD", "Proceeds CAD", "Outlays CAD", "ACB CAD", "Gain before superficial loss", "Loss denied", "Of which lost for good", "Gain or loss", "Incomplete", "Notes"],
    ...rows.map((d) => [
      d.date, d.owner, d.accountName, d.symbol, d.name, d.kind === "roc" ? "Return of capital over cost" : "Sale",
      d.units.toDecimalPlaces(6).toString(), d.currency, d.rate?.toString() ?? "",
      d.proceeds.toFixed(2), d.outlays.toFixed(2), d.acb.toFixed(2), d.gainBeforeRules.toFixed(2),
      d.denied.toFixed(2), d.lost.toFixed(2), d.gain.toFixed(2), d.incomplete ? "yes" : "",
      d.notes.map((n) => n.text).join(" "),
    ]),
  ]);
}
