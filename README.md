# Canadian Tax Toolkit for Wealthfolio

An add-on for [Wealthfolio](https://github.com/wealthfolio/wealthfolio) for Canadian investors. It works out adjusted cost base (ACB) the way the CRA asks for it, averaged per person over all of their taxable accounts, and helps with superficial losses, T3 slips, Schedule 3 and Form T1135. It was called "Canadian ACB" up to version 0.2.

**This is not tax advice.** Check the figures against your slips and statements before you file. This is an independent project. It is not made or endorsed by Wealthfolio.

## What it does

- **Pools cost per person.** Shares of the same security in two brokerages share one average cost. TFSA, RRSP, RESP and other registered accounts stay out of it.
- **Finds superficial losses.** It looks 30 days either way for purchases by you or your spouse, registered accounts included. It denies the whole loss or part of it, and adds the denied part to the replacement shares.
- **Checks before you sell.** For each taxable holding below its cost, it shows whether a sale today would be superficial, which purchase causes it, what selling only part would do, and the first safe dates to sell or buy back. It uses Wealthfolio's latest prices and assumes nobody buys in the next 30 days.
- **Lists each year's sales** with proceeds, cost, outlays and gain or loss in CAD, and exports them with Schedule 3's columns.
- **Applies T3 slips.** Enter return of capital (box 42) and reinvested distributions once per fund, per unit or as one person's total. Every taxable account's cost follows.
- **Adds up foreign property for Form T1135.** Per person and year: the highest total cost, gross income, gains and top countries, with a notice from CAD 90,000. You can add property held outside Wealthfolio.
- **Warns about funds on the same index.** If you or your spouse recently bought another fund that follows the same index, "Before you sell" says so.
- **Uses Bank of Canada rates** for the day of each transaction.
- **Never changes your transactions.** What you enter here is kept in the add-on's own settings.

Return of capital, reinvested (notional) distributions, DRIPs, splits, transfers and conversions recorded in Wealthfolio are included.

## Install

Needs Wealthfolio 3.14 or newer.

1. Download the ZIP from the [latest release](https://github.com/dnswus/wealthfolio-canadian-acb/releases/latest). Don't unzip it. (To build it yourself: `npm install && npm run bundle`, which writes it to `dist/`.)
2. In Wealthfolio open **Settings > Add-ons > Install from File** and choose the ZIP.
3. Tick `www.bankofcanada.ca` under **Network hosts** (it starts unticked; without it, Wealthfolio's own rates are used). Install, then open **Canadian Tax** in the sidebar.
4. In **Setup**, say who owns each account, whether it is taxable, who is married to whom, and which listings are the same security (for example DLR and DLR.U).

## Read this before you rely on it

- **Your full history has to be in Wealthfolio**, from the first purchase of anything you still hold or sold. The **Checks** tab lists missing purchases, prices and rates it can see. It cannot see an account you never added, and Wealthfolio hides the transactions of archived accounts from add-ons, so unarchive any that held shares.
- **Dates.** Years and the 30 days use the dates recorded in Wealthfolio. The CRA goes by settlement dates. Sales around year-end and purchases just outside the 30 days are pointed out.
- **Partial superficial losses** use the CRA's formula: the least of units sold, units acquired in the 61 days and units still held at the end, divided by units sold. When several people or accounts bought, the denied loss is shared by units held at the end. That sharing is one defensible reading, not a published rule. Sales of one security on one day count as a single sale. If the buyer kept none and only someone else still holds shares, the loss is denied, left out of every cost base and flagged.
- **Schedule 3 file.** A denied loss lowers the cost base in that file, so each row still adds up. The details file has the original figures.
- **Affiliated persons** means you, your spouse and both your registered accounts. Corporations, partnerships and trusts are not handled.
- **T3 slips.** Return of capital (box 42) and reinvested distributions count once you enter them under **T3 slips** or record them in Wealthfolio. Don't do both: some brokers, Wealthsimple among them, already export them. The add-on warns when Wealthfolio has one for the same fund around the same year, early the next year included. Per-unit amounts on each distribution's own date are the most exact. A year-end total does not correct a sale made earlier that year.
- **Form T1135.** It only knows what is in Wealthfolio and what you add, so it can't tell you that you don't have to file. Where each company or fund is resident starts as a guess that you confirm. Cost is measured at the end of each day. Part B's market values are not worked out.
- **Funds on the same index.** Whether the CRA treats them as identical property is not settled, so this is only a warning. Cost bases and past sales don't change. The index is read from the fund's name; add or untick groups in **Setup**.
- **Transfers** to a registered account or to someone other than your spouse count as sales at market value. These are flagged, not calculated.
- **Not supported:** options, short sales, denying losses across different funds, capital gains reserves, foreign tax credits, Quebec's TP forms, and the capital gains or attribution rules for children.
- **Before 2017** the Bank of Canada's noon rate is used for USD, back to May 2007. Where the Bank has no rate, Wealthfolio's is used and the row says so.

## Privacy

Everything is worked out inside Wealthfolio. The only thing sent out is a request to the Bank of Canada for a currency's rates from a start date. Setup is saved in Wealthfolio's add-on storage.

## Development

```bash
npm install
npm test
npm run type-check
npm run bundle
```

The rules are in `src/engine`, which has no Wealthfolio or React code in it. All test data is made up; please never put real transactions in an issue or a test.

`tests/compare.test.ts` checks the results against the published examples of [tsiemens/acb](https://github.com/tsiemens/acb), an independent command-line ACB calculator.

## Licence

MIT
