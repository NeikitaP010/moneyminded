// Fetch end-of-day closing prices (keyless, no API credentials) and write
// assets/quotes.json. Runs only on GitHub's servers via the scheduled Action,
// never in the browser. Source: Yahoo Finance v8 chart endpoint.
//
// The 8 portfolio holdings plus SPY (benchmark) drive the portfolio page.
// MSFT and NVDA are fetched for the watchlist only and are excluded from
// portfolio value and returns by the page itself.
import { writeFile } from "node:fs/promises";

const SYMS = ["CMG", "NKE", "SBUX", "MCD", "AAPL", "COST", "V", "DIS", "SPY", "MSFT", "NVDA"];
const SPY_BASELINE = 751.71;          // verified SPY close on the start date (Jul 9, 2026)
const SPY_BASELINE_DATE = "2026-07-09";
const UA = "Mozilla/5.0 (compatible; moneyminded-price-bot)";

async function fetchQuote(sym) {
  const u = `https://query1.finance.yahoo.com/v8/finance/chart/${sym}?interval=1d&range=5d`;
  const res = await fetch(u, { headers: { "User-Agent": UA } });
  if (!res.ok) throw new Error(`${sym} HTTP ${res.status}`);
  const j = await res.json();
  const meta = j?.chart?.result?.[0]?.meta;
  const price = meta?.regularMarketPrice;
  if (!Number.isFinite(price)) throw new Error(`${sym} no price in response`);
  return { price, time: meta.regularMarketTime };
}

async function main() {
  const prices = {};
  let asOf = null;
  const errs = [];
  for (const sym of SYMS) {
    try {
      const { price, time } = await fetchQuote(sym);
      prices[sym] = Math.round(price * 100) / 100;
      if (time) asOf = new Date(time * 1000).toISOString().slice(0, 10);
    } catch (e) {
      errs.push(String(e.message || e));
    }
  }
  if (Object.keys(prices).length === 0) {
    throw new Error("No prices fetched. Errors: " + errs.join("; "));
  }
  if (errs.length) console.error("Partial fetch:", errs.join("; "));

  const data = {
    asOf: asOf || new Date().toISOString().slice(0, 10),
    source: "Yahoo Finance (regular market close)",
    prices,
    spyBaseline: SPY_BASELINE,
    spyBaselineDate: SPY_BASELINE_DATE,
  };
  await writeFile("assets/quotes.json", JSON.stringify(data, null, 2) + "\n");
  console.log("Wrote assets/quotes.json:\n" + JSON.stringify(data, null, 2));
}

main().catch((e) => { console.error(e); process.exit(1); });
