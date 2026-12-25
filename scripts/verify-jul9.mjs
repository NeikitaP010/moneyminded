// One-off investigation: pull real July 9, 2026 OHLC for every holding + SPY,
// plus current MSFT/NVDA, so we can check the recorded purchase prices against
// verified historical data. Logs JSON to the Action output. Not part of the
// production feed.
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
async function cur(sym){
  const u=`https://query1.finance.yahoo.com/v8/finance/chart/${sym}?interval=1d&range=5d`;
  const r=await fetch(u,{headers:{"User-Agent":UA}});
  if(!r.ok) return null;
  return (await r.json())?.chart?.result?.[0]?.meta?.regularMarketPrice ?? null;
}

const out={};
for(const s of SYMS) out[s]=await hist(s);
out.current_watchlist={MSFT: await cur("MSFT"), NVDA: await cur("NVDA")};
console.log("VERIFY_JSON_START");
console.log(JSON.stringify(out,null,2));
console.log("VERIFY_JSON_END");
