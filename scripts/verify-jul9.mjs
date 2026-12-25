// Methodology record (not part of the daily feed).
//
// The portfolio's purchase prices are defined as each stock's VERIFIED closing
// price on the start date, July 9, 2026. This one-off script pulls the real
// July 9, 2026 OHLC for every holding and SPY from Yahoo Finance so the recorded
// purchase prices can be checked against genuine historical data. It was used to
// reconcile the original (estimated) prices to verified July 9 closes.
//
// Run manually with: node scripts/verify-jul9.mjs
const UA = "Mozilla/5.0 (compatible; moneyminded-verify)";
const SYMS = ["CMG","NKE","SBUX","MCD","AAPL","COST","V","DIS","SPY"];
const p1 = Math.floor(Date.UTC(2026,6,6)/1000);    // Jul 6 2026
const p2 = Math.floor(Date.UTC(2026,6,13)/1000);   // Jul 13 2026

async function hist(sym){
  const u=`https://query1.finance.yahoo.com/v8/finance/chart/${sym}?period1=${p1}&period2=${p2}&interval=1d`;
  const r=await fetch(u,{headers:{"User-Agent":UA}});
  if(!r.ok) return {error:"HTTP "+r.status};
  const res=(await r.json())?.chart?.result?.[0];
  if(!res) return {error:"no result"};
  const ts=res.timestamp||[]; const q=res.indicators?.quote?.[0]||{};
  const round=x=>x==null?null:Math.round(x*100)/100;
  const rows=ts.map((t,i)=>({date:new Date(t*1000).toISOString().slice(0,10),
    open:round(q.open?.[i]),high:round(q.high?.[i]),low:round(q.low?.[i]),close:round(q.close?.[i])}));
  return {jul9: rows.find(x=>x.date==="2026-07-09")||null, window: rows};
}

const out={};
for(const s of SYMS) out[s]=await hist(s);
console.log(JSON.stringify(out,null,2));
