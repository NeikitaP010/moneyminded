// Fetch end-of-day closing prices from Stooq (keyless, no API credentials) and
// write assets/quotes.json. The static site reads that file; this script runs
// only on GitHub's servers via the scheduled Action, never in the browser.
import { writeFile } from "node:fs/promises";

const SYMS = {
  CMG: "cmg.us", NKE: "nke.us", SBUX: "sbux.us", MCD: "mcd.us",
  AAPL: "aapl.us", COST: "cost.us", V: "v.us", DIS: "dis.us", SPY: "spy.us",
};
const SPY_BASELINE = 751.16;        // SPY close on the portfolio start date
const SPY_BASELINE_DATE = "2026-07-09";

const url = "https://stooq.com/q/l/?s=" + Object.values(SYMS).join(",") + "&f=sd2t2ohlcv&h&e=csv";

function parseCSV(text) {
  const lines = text.trim().split(/\r?\n/);
  const header = lines[0].split(",").map((s) => s.trim().toLowerCase());
  const iSym = header.indexOf("symbol"), iDate = header.indexOf("date"), iClose = header.indexOf("close");
  const out = {};
  let asOf = null;
  for (const line of lines.slice(1)) {
    const c = line.split(",");
    const sym = (c[iSym] || "").trim().toLowerCase();
    const close = parseFloat(c[iClose]);
    const date = (c[iDate] || "").trim();
    if (sym && Number.isFinite(close)) out[sym] = close;
    if (date && date !== "N/D") asOf = date;
  }
  return { out, asOf };
}

async function main() {
  const res = await fetch(url, { headers: { "User-Agent": "moneyminded-price-bot" } });
  if (!res.ok) throw new Error("Stooq HTTP " + res.status);
  const text = await res.text();
  const { out, asOf } = parseCSV(text);

  const prices = {};
  for (const [SYM, stooq] of Object.entries(SYMS)) {
    if (Number.isFinite(out[stooq])) prices[SYM] = out[stooq];
  }
  const got = Object.keys(prices).length;
  if (got === 0) throw new Error("No prices parsed from Stooq response:\n" + text.slice(0, 500));
  if (got < Object.keys(SYMS).length) {
    console.error(`Warning: parsed ${got}/${Object.keys(SYMS).length} symbols`);
  }

  const data = {
    asOf: asOf || new Date().toISOString().slice(0, 10),
    source: "Stooq (end-of-day close)",
    prices,
    spyBaseline: SPY_BASELINE,
    spyBaselineDate: SPY_BASELINE_DATE,
  };
  await writeFile("assets/quotes.json", JSON.stringify(data, null, 2) + "\n");
  console.log("Wrote assets/quotes.json:\n" + JSON.stringify(data, null, 2));
}

main().catch((e) => { console.error(e); process.exit(1); });
