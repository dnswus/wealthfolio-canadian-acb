import type { Account } from "@wealthfolio/addon-sdk";
import type { ForeignExtra } from "./engine/t1135";
import type { Slip, Treatment } from "./engine/types";

export interface AccountConfig {
  owner: string;
  treatment: Treatment;
}

export interface Config {
  version: 1;
  /** False until the person has looked at the setup once. */
  confirmed: boolean;
  accounts: Record<string, AccountConfig>;
  spouses: [string, string][];
  /** Asset ids that are the same property for tax. */
  sameSecurity: string[][];
  /** Suggested groups the person said are different securities, as sorted ids joined with "|". */
  dismissed: string[];
  slips: Slip[];
  /** Where each company or fund is resident, by asset id: "CAN", "USA"… */
  residence: Record<string, string>;
  foreign: ForeignExtra[];
  /** Funds the person says follow the same index, on top of those found by name. */
  sameIndex: string[][];
  /** Index names found by the add-on that should not give warnings. */
  indexIgnored: string[];
}

export const CONFIG_KEY = "config";

export const emptyConfig = (): Config => ({
  version: 1, confirmed: false, accounts: {}, spouses: [], sameSecurity: [], dismissed: [],
  slips: [], residence: {}, foreign: [], sameIndex: [], indexIgnored: [],
});

export function parseConfig(text: string | null): Config {
  if (!text) return emptyConfig();
  try {
    const value = JSON.parse(text) as Partial<Config>;
    return value.version === 1 ? { ...emptyConfig(), ...value } : emptyConfig();
  } catch {
    return emptyConfig();
  }
}

const REGISTERED = /\b(tfsa|rrsp|resp|fhsa|rrif|rdsp|lira|lif|lrsp|rpp|dpsp|celi|reer|reee|celiapp|ferr|reei|cri|registered|enregistr\w*)\b/i;
const TAXABLE = /\b(non[\s-]?registered|non[\s-]?enregistr\w*|taxable|imposable)\b/i;

/** A first guess from the account's type, name and group. The person confirms it. */
export function guessAccount(account: Pick<Account, "name" | "group" | "accountType">): AccountConfig {
  const text = `${account.name} ${account.group ?? ""}`;
  const treatment: Treatment =
    account.accountType === "CASH" || account.accountType === "CREDIT_CARD" ? "ignore"
    : TAXABLE.test(text) ? "taxable"
    : REGISTERED.test(text) ? "registered"
    : "taxable";
  const owner = /\(([^()]{1,40})\)\s*$/.exec(account.name)?.[1]?.trim();
  return { owner: owner && !REGISTERED.test(owner) && !/^[A-Z]{3}$/.test(owner) ? owner : "Me", treatment };
}

/** The saved setting for each account, with a guess for those not seen before. */
export function resolveAccounts(accounts: Account[], config: Config): Map<string, AccountConfig> {
  return new Map(accounts.map((a) => [a.id, config.accounts[a.id] ?? guessAccount(a)]));
}

export interface AssetInfo {
  id: string;
  symbol: string;
  name: string;
  currency: string;
  /** Market identifier code, e.g. XTSE. */
  exchange?: string;
}

/** DLR.U.TO, DLR-U.TO and DLR.TO share the root DLR; so do SHOP and SHOP.TO. */
const root = (symbol: string) =>
  symbol.toUpperCase().replace(/\.(TO|V|NE|CN|TSX|NEO)$/, "").replace(/[.-](U|USD)$/, "");

export const groupId = (ids: string[]) => [...ids].sort().join("|");

/** Assets that look like two listings of one security and have not been decided on yet. */
export function suggestGroups(assets: AssetInfo[], config: Config): AssetInfo[][] {
  const groups = new Map<string, AssetInfo[]>();
  for (const asset of assets) groups.set(root(asset.symbol), [...(groups.get(root(asset.symbol)) ?? []), asset]);
  return [...groups.values()].filter((group) => {
    if (group.length < 2) return false;
    const ids = group.map((a) => a.id);
    if (config.dismissed.includes(groupId(ids))) return false;
    return !config.sameSecurity.some((saved) => ids.every((id) => saved.includes(id)));
  });
}

const CANADIAN_MARKETS = /^(XTSE|XTSX|XCNQ|XATS|NEOE|XNEO)$/i;
/** Companies often held through their US listing that are not US residents. */
const KNOWN: Record<string, string> = {
  ...Object.fromEntries("SHOP RY TD BNS BMO CM ENB CNQ SU CNI CP TRP BCE TU MFC SLF NTR".split(" ").map((s) => [s, "CAN"])),
  SPOT: "LUX",
};

/** A first guess at where a company or fund is resident. The person confirms it. */
export function guessResidence(listings: AssetInfo[]): string | null {
  if (listings.some((a) => /\bCDRs?\b|depositary receipt/i.test(a.name))) return null;
  const canadian = listings.some((a) =>
    CANADIAN_MARKETS.test(a.exchange ?? "") || /[.-]U$|\.(TO|V|NE|CN)$/i.test(a.symbol) || (a.currency === "CAD" && !a.exchange));
  if (canadian) return "CAN";
  const known = listings.map((a) => KNOWN[a.symbol.toUpperCase()]).find(Boolean);
  return known ?? (listings.some((a) => a.currency === "USD") ? "USA" : null);
}

export interface Residence {
  code: string | null;
  confirmed: boolean;
}

/** Residence per security, where `key` is the first asset id of a group of listings. */
export function residenceOf(key: string, assets: AssetInfo[], config: Config): Residence {
  const ids = config.sameSecurity.find((g) => g[0] === key) ?? [key];
  const saved = ids.map((id) => config.residence[id]).find(Boolean);
  if (saved) return { code: saved, confirmed: true };
  return { code: guessResidence(assets.filter((a) => ids.includes(a.id))), confirmed: false };
}
