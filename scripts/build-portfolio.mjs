// Pre-render portfolio/index.html with the latest verified prices and all notes
// baked into the HTML, so the page is complete without JavaScript (for readers,
// reviewers and search engines). JavaScript only handles expand/collapse.
// Runs in the daily GitHub Action after prices are fetched; can also run locally.
import { readFile, writeFile } from "node:fs/promises";
import { HOLDINGS, WATCHLIST, INVESTED, SPY_BASELINE, CRIT_DATE } from "./portfolio-data.mjs";

const esc = s => String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");
const money = n => "$"+n.toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:2});
const signMoney = n => (n>=0?"+":"\u2212")+"$"+Math.abs(n).toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:2});
const pct = n => (n>=0?"+":"")+n.toFixed(2)+"%";
const cls = n => n>=0?"pos":"neg";

async function main(){
  let q = { prices:{}, asOf:null, spyBaseline:SPY_BASELINE };
  try { q = JSON.parse(await readFile("assets/quotes.json","utf8")); } catch {}
  const prices = q.prices || {};
  const asOf = q.asOf || "last close";
  const spyBase = q.spyBaseline || SPY_BASELINE;

  // Per-holding computation
  let curTotal = 0;
  const rows = HOLDINGS.map(h => {
    const p = prices[h.sym];
    const have = Number.isFinite(p);
    const mv = have ? p*h.shares : null;
    if (have) curTotal += mv;
    const gl = have ? mv - h.cost : null;
    const glp = have ? gl/h.cost*100 : null;
    return { h, have, p, mv, gl, glp };
  });

  const holdingRows = rows.map(r => {
    const h = r.h;
    const cur = r.have ? money(r.p) : "<span class='pend'>&mdash;</span>";
    const gl = r.have ? `<span class="${cls(r.gl)}">${signMoney(r.gl)} (${pct(r.glp)})</span>` : "<span class='pend'>&mdash;</span>";
    const weight = (r.have && curTotal>0) ? pct(r.mv/curTotal*100).replace("+","") : pct(h.cost/INVESTED*100).replace("+","")+" (at cost)";
    return `        <tr class="row rowbtn" role="button" tabindex="0" aria-expanded="false">
          <td class="cocell"><span class="caret">&#9656;</span> <span class="co">${esc(h.name)}</span></td>
          <td><span class="tk">${h.sym}</span></td>
          <td class="num" data-label="Bought at">${money(h.buy)}</td>
          <td class="num" data-label="Current">${cur}</td>
          <td class="num" data-label="Gain/Loss">${gl}</td>
          <td class="watch">${esc(h.watch)}</td>
        </tr>
        <tr class="detail"><td colspan="6">
          <div class="dgrid">
            <span class="dk">Purchase date</span><span class="dv">Jul 9, 2026</span>
            <span class="dk">Shares</span><span class="dv">${h.shares}</span>
            <span class="dk">Purchase price</span><span class="dv">${money(h.buy)}</span>
            <span class="dk">Original investment</span><span class="dv">${money(h.cost)}</span>
            <span class="dk">Current market value</span><span class="dv">${r.have?money(r.mv):"&mdash;"}</span>
            <span class="dk">Dollar gain/loss</span><span class="dv ${r.have?cls(r.gl):""}">${r.have?signMoney(r.gl):"&mdash;"}</span>
            <span class="dk">Portfolio weight</span><span class="dv">${weight}</span>
          </div>
          <div class="note-h">Why I invested</div><p class="note-p">${esc(h.why)}</p>
          <div class="note-h">What could go wrong</div><p class="note-p">${esc(h.risk)}</p>
          <div class="note-h">What would change my mind <span class="note-date">&middot; ${CRIT_DATE}</span></div><p class="note-p">${esc(h.change)}</p>
        </td></tr>`;
  }).join("\n");

  const watchRows = WATCHLIST.map(w => {
    const p = prices[w.sym];
    const cur = Number.isFinite(p) ? money(p) : "<span class='pend'>&mdash;</span>";
    return `        <tr class="row rowbtn" role="button" tabindex="0" aria-expanded="false">
          <td class="cocell"><span class="caret">&#9656;</span> <span class="co">${esc(w.name)}</span></td>
          <td><span class="tk">${w.sym}</span></td>
          <td class="num" data-label="Current">${cur}</td>
          <td class="watch">${esc(w.watch)}</td>
        </tr>
        <tr class="detail"><td colspan="4">
          <div class="note-h">Why I'm interested</div><p class="note-p">${esc(w.interested)}</p>
          <div class="note-h">What concerns me</div><p class="note-p">${esc(w.concern)}</p>
          <div class="note-h">What would make me consider investing <span class="note-date">&middot; ${CRIT_DATE}</span></div><p class="note-p">${esc(w.consider)}</p>
        </td></tr>`;
  }).join("\n");

  const allHave = rows.every(r => r.have) && Number.isFinite(prices.SPY);
  const curVal = allHave ? money(curTotal) : "&mdash;";
  const ret = allHave ? pct((curTotal-INVESTED)/INVESTED*100) : "&mdash;";
  const retCls = allHave ? cls((curTotal-INVESTED)/INVESTED) : "";
  const spyR = allHave ? pct((prices.SPY-spyBase)/spyBase*100) : "&mdash;";
  const spyCls = allHave ? cls((prices.SPY-spyBase)/spyBase) : "";
  const fmtDate = x => { const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(x); if(!m) return x; const mo=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"][+m[2]-1]; return `${mo} ${+m[3]}, ${m[1]}`; };
  const updated = allHave ? `Prices update daily after the market closes (last updated ${fmtDate(asOf)}).` : "Prices update daily after the market closes.";

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Portfolio · Money Minded</title>
<meta name="claude:search" content="The Portfolio page of Money Minded, a high school student investing site by Neikita Pol. It shows a simulated eight-stock paper portfolio started July 2026: a four-metric summary (invested, current value, price return, S&P 500 return) and a holdings table with ticker, buy price, current price, gain or loss, and a one-line question she is watching. Rows expand to reveal purchase details and her reasoning. Below is a watchlist of two companies she is researching, Microsoft and Nvidia, also expandable. Prices update daily from an automated feed and are rendered into the page. Clean, light, forest-green accents.">
<meta name="description" content="Neikita Pol's simulated eight-stock paper portfolio and a short watchlist: holdings, performance against the S&P 500, and the reasoning behind each position.">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Money Minded">
<meta property="og:title" content="Portfolio · Money Minded">
<meta property="og:description" content="Neikita Pol's simulated eight-stock paper portfolio and a short watchlist: holdings, performance against the S&amp;P 500, and the reasoning behind each position.">
<meta property="og:url" content="https://moneyminded.it.com/portfolio/">
<meta property="og:image" content="https://moneyminded.it.com/assets/og-default.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="Portfolio · Money Minded">
<meta name="twitter:description" content="Neikita Pol's simulated eight-stock paper portfolio and a short watchlist: holdings, performance against the S&amp;P 500, and the reasoning behind each position.">
<meta name="twitter:image" content="https://moneyminded.it.com/assets/og-default.png">
<link rel="canonical" href="https://moneyminded.it.com/portfolio/">
<link rel="stylesheet" href="/styles.css">
<script>document.documentElement.classList.add('js')</script>
</head>
<body>
<header class="site"><div class="wrap">
  <a class="logo" href="/">Money Minded</a>
  <p class="site-sub">Investing notes by Neikita Pol.</p>
  <nav class="mainnav">
    <a href="/">Articles</a>
    <a href="/portfolio/" class="active">Portfolio</a>
    <a href="/about/">About</a>
  </nav>
</div></header>

<main><div class="wrap">
  <h1 class="pf-title">My Portfolio</h1>
  <p class="pf-sub">Simulated portfolio &middot; Started July 9, 2026</p>
  <p class="pf-intro">I started this portfolio to understand how businesses perform and whether my reasons for investing in them hold up over time.</p>

  <div class="summary">
    <div class="metric"><span class="mlabel">Invested</span><span class="mval">${money(INVESTED)}</span></div>
    <div class="metric"><span class="mlabel">Current Value</span><span class="mval">${curVal}</span></div>
    <div class="metric"><span class="mlabel">Price Return</span><span class="mval ${retCls}">${ret}</span></div>
    <div class="metric"><span class="mlabel">S&amp;P 500 (SPY)</span><span class="mval ${spyCls}">${spyR}</span></div>
  </div>

  <table class="pf">
    <thead><tr>
      <th>Company</th><th>Ticker</th>
      <th class="num">Bought at</th><th class="num">Current</th><th class="num">Gain/Loss</th>
      <th class="watchcol">What I'm watching</th>
    </tr></thead>
    <tbody id="pfbody">
${holdingRows}
    </tbody>
  </table>
  <p class="updated">${updated}</p>
  <p class="updated">Each stock is treated as if I bought it at its July 9, 2026 closing price and held a fixed number of shares. I compare my portfolio against the S&amp;P 500 (SPY) over the same period, starting from its July 9 close of ${money(spyBase)}. Both figures are based on price changes only and leave out dividends.</p>

  <h2 class="sec watchlist-head">My Watchlist</h2>
  <p class="pf-intro">Companies I'm researching before deciding whether to invest. They are not part of the portfolio above and are excluded from its value and returns.</p>
  <table class="pf">
    <thead><tr>
      <th>Company</th><th>Ticker</th><th class="num">Current</th><th class="watchcol">What I'm watching</th>
    </tr></thead>
    <tbody id="wlbody">
${watchRows}
    </tbody>
  </table>
</div></main>

<footer class="site-foot"><div class="wrap">
  Simulated portfolio for educational purposes only. Nothing here constitutes investment advice.<br>
  &copy; 2026 Money Minded &middot; Neikita Pol &middot; <a href="https://www.linkedin.com/in/neikita-pol/" target="_blank" rel="noopener noreferrer">LinkedIn &#8599;</a>
</div></footer>

<script>
// Progressive enhancement: content is already in the HTML. This only collapses
// the detail rows and toggles them on click. Without JS, all notes stay visible.
document.querySelectorAll("tbody").forEach(tb=>{
  const btns=[...tb.querySelectorAll(".rowbtn")];
  btns.forEach((btn)=>{
    const detail=btn.nextElementSibling;
    const toggle=()=>{
      const open=detail.classList.toggle("show");
      btn.classList.toggle("open",open);
      btn.setAttribute("aria-expanded",open);
    };
    btn.addEventListener("click",toggle);
    btn.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();toggle();}});
  });
});
</script>
</body>
</html>
`;
  await writeFile("portfolio/index.html", html);
  console.log(`Built portfolio/index.html (asOf ${asOf}, current ${curVal}, return ${ret}, SPY ${spyR})`);
}

main().catch(e => { console.error(e); process.exit(1); });
