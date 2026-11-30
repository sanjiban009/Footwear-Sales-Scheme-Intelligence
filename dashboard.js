"use strict";

const byId = id => document.getElementById(id);
const controls = ["year", "month", "state", "channel", "region"];
const defaults = ["2025", "8", "", "", ""];
const months = ["Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec","Jan","Feb","Mar"];
const years = [...new Set(facts.map(row => row[0]))].sort((a,b) => b-a);
const fy = year => `FY ${year}–${String(year+1).slice(-2)}`;
const range = (year, end) => `Apr ${year} – ${months[end-1]} ${year + Number(end > 9)}`;
const unique = index => [...new Set(facts.map(row => row[index]))].sort();
const number = new Intl.NumberFormat("en-IN");
const pairs = value => number.format(value);
const cash = value => {
  const abs = Math.abs(value);
  return (value < 0 ? "−" : "") + (abs >= 1e7 ? `₹${(abs/1e7).toFixed(2)} Cr` :
    abs >= 1e5 ? `₹${(abs/1e5).toFixed(2)} L` : `₹${number.format(abs)}`);
};
const pct = value => value === null ? "—" : `${(value*100).toFixed(1)}%`;
const sign = value => value > 0 ? "+" : "";
const tone = value => value < 0 ? "negative" : value > 0 ? "positive" : "muted";
const pages = {
  overview: ["FYTD overview","Sales Scheme Evaluation","FYTD sales lift, scheme profitability and recommended actions."],
  schemes: ["Scheme scorecard","Scheme Scorecard","Rank schemes by profitability and review next actions."],
  states: ["State performance","State Performance","Compare scheme profitability by state and union territory."],
};

function fill(id, values) {
  const element = byId(id);
  for (const [value,label] of values) element.add(new Option(label,value));
}
fill("year", years.map(year => [year,fy(year)]));
fill("month", months.map((month,index) => [index+1, month]));
for (const [id,index] of [["state",2],["channel",5],["region",6]]) {
  fill(id, [["","All"],...unique(index).map(value => [value,value])]);
}
function selectDefaults() {
  controls.forEach((id,index) => { byId(id).value = defaults[index]; });
}
function selection() {
  const [year, month, state, channel, region] = controls.map(id => byId(id).value);
  const matches = row => row[1] <= +month && (!state || row[2] === state) &&
    (!channel || row[5] === channel) && (!region || row[6] === region);
  const filtered = facts.filter(matches);
  return {year:+year, month:+month, rows:filtered.filter(row => row[0] === +year),
    prior:filtered.filter(row => row[0] === +year - 1)};
}
function summarize(rows) {
  const total = {base:0, shipped:0, net:0, returns:0, sales:0, spend:0, inc:0};
  for (const row of rows) {
    const [, , , , , , , baseline, shipped, returned, price, cost, discount, activation, extra] = row;
    const net = shipped - returned;
    const spend = discount + activation + extra;
    total.base += baseline;
    total.shipped += shipped;
    total.net += net;
    total.returns += returned;
    total.sales += net*price - discount;
    total.spend += spend;
    total.inc += (net-baseline)*(price-cost) - spend;
  }
  return {...total,lift:total.base ? (total.net-total.base)/total.base : null,
    roi:total.spend ? total.inc/total.spend : null,
    returnRate:total.shipped ? total.returns/total.shipped : null};
}
function classify(metrics) {
  if (metrics.inc < 0) return ["Pause","negative","Commercial Finance",
    "Hold the next rollout. Test a lower discount or activation budget before releasing funds."];
  if (metrics.returnRate >= .08) return ["Review returns","caution","Channel Operations",
    "Check size and return reasons. Pilot the offer on sizes and listings with lower returns."];
  if (metrics.roi >= .20 && metrics.lift >= .10) return ["Scale","positive","Sales Planning",
    "Extend to one comparable state or UT and confirm positive contribution against a holdout."];
  return ["Refine","caution","Category Management",
    "Pilot a smaller incentive and measure contribution before renewing the scheme."];
}
function score(rows) {
  const groups = Map.groupBy(rows,row => row[4]);
  return [...groups.values()].map(group => {
    const metrics = summarize(group);
    return {...metrics, detail:group[0][3], name:group[0][4], decision:classify(metrics)};
  }).sort((a,b) => b.inc-a.inc);
}
function kpi(label, value, comparison, css="muted") {
  return `<div class="kpi"><small>${label}</small><b>${value}</b><em class="${css}">${comparison}</em></div>`;
}
function kpis(current, previous) {
  const yoy = previous.sales ? (current.sales-previous.sales)/previous.sales : null;
  const diff = current.inc-previous.inc;
  return `<div class="kpis">
    ${kpi("Promoted net sales",cash(current.sales),yoy===null ? "No prior FYTD" : sign(yoy)+pct(yoy)+" vs prior FYTD",tone(yoy))}
    ${kpi("Net pair lift",pct(current.lift),pairs(current.net-current.base)+" incremental pairs",tone(current.lift))}
    ${kpi("Scheme spend",cash(current.spend),"Discounts + execution costs")}
    ${kpi("Incremental contribution",cash(current.inc),previous.base ? sign(diff)+cash(diff)+" vs prior FYTD" : "No prior FYTD",tone(previous.base ? diff : current.inc))}
    ${kpi("Scheme ROI",pct(current.roi),"Incremental contribution ÷ spend",tone(current.roi))}
    </div>`;
}
function chart(rows, prior, end) {
  const displayedMonths = months.slice(0,end);
  const monthly = data => displayedMonths.map((_,i)=>summarize(data.filter(row=>row[1]===i+1)).inc);
  const current = monthly(rows);
  const previous = prior.length ? monthly(prior) : [];
  const min = Math.min(0,...current,...previous);
  const max = Math.max(0,...current,...previous);
  const span = max-min || 1;
  const position = value => 100*(value-min)/span;
  const zero = position(0);
  const bar = (amount,series) => `<span class="plot-bar ${series}" style="left:${Math.min(zero,position(amount))}%;width:${Math.abs(position(amount)-zero)}%"></span>`;
  return `<table class="labeled-chart"><thead><tr><th scope="col">Month</th><th scope="col">Contribution</th>
    <th scope="col" class="num current-value">Selected FY</th>${previous.length ? '<th scope="col" class="num prior-value">Prior FY</th>' : ""}</tr></thead>
    <tbody>${displayedMonths.map((month,i)=>`<tr>
    <th scope="row">${month}</th>
    <td aria-hidden="true"><div class="plot-area"><span class="plot-zero" style="left:${zero}%"></span>
      ${bar(current[i],"current-bar")}${previous.length ? bar(previous[i],"prior-bar") : ""}</div></td>
    <td class="num current-value" title="₹${number.format(current[i])}">${cash(current[i])}</td>
    ${previous.length ? `<td class="num prior-value" title="₹${number.format(previous[i])}">${cash(previous[i])}</td>` : ""}
    </tr>`).join("")}</tbody></table>`;
}
function decisionCard(item) {
  const [label,css,owner,action] = item.decision;
  return `<div class="decision"><h3><span class="pill ${css}">${label}</span>${item.name}</h3>
    <p><strong>${item.detail}</strong> · ${cash(item.inc)} contribution · ${pct(item.roi)} ROI · ${pct(item.returnRate)} returns</p>
    <p><strong>${owner}</strong> · ${action}</p></div>`;
}
function table(items) {
  return `<div class="scroll"><table><thead><tr><th>Scheme / category</th><th class="num">Net sales</th>
    <th class="num">Pair lift</th><th class="num">Spend</th><th class="num">Incremental contribution</th>
    <th class="num">ROI</th><th class="num">Returns</th><th>Decision</th></tr></thead><tbody>${items.map(item=>
    `<tr><td><strong>${item.name}</strong><small>${item.detail}</small></td><td class="num">${cash(item.sales)}</td>
    <td class="num">${pct(item.lift)}</td><td class="num">${cash(item.spend)}</td>
    <td class="num ${tone(item.inc)}">${cash(item.inc)}</td><td class="num">${pct(item.roi)}</td>
    <td class="num">${pct(item.returnRate)}</td><td><span class="pill ${item.decision[1]}">${item.decision[0]}</span></td></tr>`).join("")}
    </tbody></table></div>`;
}
function statePerformance(rows, prior) {
  const previous = Map.groupBy(prior, row=>row[2]);
  const markets = [...Map.groupBy(rows,row=>row[2])].map(([name,group])=>{
    const current = summarize(group);
    const priorRows = previous.get(name);
    return {...current, name, region:group[0][6], change:priorRows ? current.inc-summarize(priorRows).inc : null};
  }).sort((a,b)=>b.inc-a.inc);
  const top = markets[0];
  const bottom = markets.at(-1);
  const insight = markets.length === 1
    ? `<strong>${top.name}</strong> delivered ${cash(top.inc)} in incremental contribution. ${top.inc < 0 ? "Review the loss-making offers in the Scheme Scorecard before renewing them." : "Check which schemes drove the gain before expanding to another market."}`
    : `<strong>${top.name}</strong> ranks highest at ${cash(top.inc)}, and <strong>${bottom.name}</strong> ranks lowest at ${cash(bottom.inc)}. ${bottom.inc < 0 ? "Review negative-contribution schemes in the lowest-ranked market before committing its next promotion budget." : "Compare state-level ROI and returns before expanding the strongest schemes."}`;
  return `<p class="reading">${insight}</p><section class="panel table-panel"><h2>State and UT ranking</h2>
    <p class="muted">Ranked by incremental contribution · ${markets.length} markets</p><div class="scroll"><table>
    <thead><tr><th>State / UT</th><th>Region</th><th class="num">Net sales</th><th class="num">Pair lift</th><th class="num">Incremental contribution</th><th class="num">Change vs prior FYTD</th><th class="num">ROI</th></tr></thead>
    <tbody>${markets.map(item=>`<tr><td><strong>${item.name}</strong></td><td>${item.region}</td><td class="num">${cash(item.sales)}</td>
    <td class="num">${pct(item.lift)}</td><td class="num ${tone(item.inc)}">${cash(item.inc)}</td>
    <td class="num ${tone(item.change)}">${item.change===null?"—":sign(item.change)+cash(item.change)}</td><td class="num">${pct(item.roi)}</td></tr>`).join("")}</tbody></table></div></section>`;
}
function render() {
  const route = location.hash.slice(1);
  const page = Object.hasOwn(pages,route) ? route : "overview";
  const [breadcrumb,title,subtitle] = pages[page];
  for (const link of document.querySelectorAll("nav a")) {
    if (link.dataset.page === page) link.setAttribute("aria-current","page");
    else link.removeAttribute("aria-current");
  }
  byId("breadcrumb").textContent = breadcrumb;
  byId("title").textContent = title;
  byId("subtitle").textContent = subtitle;
  const {year,month,rows,prior} = selection();
  byId("export").disabled = !rows.length;
  const period = `<p class="period"><strong>${fy(year)}</strong> · ${range(year,month)} ${prior.length ? "vs "+range(year-1,month) : "· Prior FYTD unavailable for this selection"}</p>`;
  if (!rows.length) {
    byId("content").innerHTML = period + '<section class="panel">No matching schemes. Change or reset the filters.</section>';
    return;
  }
  const current = summarize(rows);
  if (page === "states") {
    byId("content").innerHTML = period + kpis(current,summarize(prior)) + statePerformance(rows,prior);
    return;
  }
  const items = score(rows);
  const scale = items.find(item=>item.decision[0]==="Scale");
  const pause = [...items].reverse().find(item=>item.decision[0]==="Pause");
  const review = items.find(item=>item.decision[0]==="Review returns");
  const priority = [...new Set([scale,pause,review,...items].filter(Boolean))].slice(0,3);
  const scorecard = `<section class="panel table-panel"><h2>${page==="overview"?"Leading schemes":"All schemes in scope"}</h2><p class="muted">Ranked by incremental contribution · ${items.length} schemes</p>${table(page==="overview"?items.slice(0,4):items)}</section>`;
  if (page === "schemes") {
    byId("content").innerHTML = period + kpis(current,summarize(prior)) + scorecard +
      `<section class="panel method"><h2>Next action by scheme</h2>${items.map(decisionCard).join("")}</section>`;
    return;
  }
  const versusBaseline = current.lift >= 0 ? "above" : "below";
  const direction = current.inc >= 0 ? "generated" : "lost";
  const exposure = items.filter(item => item.inc < 0);
  const loss = exposure.reduce((total,item)=>total+item.inc,0);
  const reading = `Net pairs were <strong>${pct(Math.abs(current.lift))} ${versusBaseline} baseline</strong>. The schemes ${direction} <strong>${cash(Math.abs(current.inc))}</strong> after costs.` +
    (exposure.length ? ` ${exposure.length} of ${items.length} schemes contributed a combined ${cash(loss)}.` : "");
  byId("content").innerHTML = period + kpis(current,summarize(prior)) +
    `<p class="reading">${reading}</p><div class="grid"><section class="panel"><h2>Incremental contribution by month</h2>
    <p class="muted">Net of scheme spend · INR</p>${chart(rows,prior,month)}</section>
    <section class="panel"><h2>Decisions for the next cycle</h2><p class="muted">Priority schemes and accountable owners</p>
    ${priority.map(decisionCard).join("")}</section></div>` + scorecard;
}

selectDefaults();
for (const id of controls) byId(id).addEventListener("change",render);
byId("reset").addEventListener("click", () => { selectDefaults(); render(); });
byId("export").addEventListener("click", () => {
  const {year,month,rows} = selection();
  const csv = [fields,...rows].map(row=>row.map(value=>`"${String(value).replaceAll('"','""')}"`).join(",")).join("\r\n");
  const url = URL.createObjectURL(new Blob(["\uFEFF",csv], {type:"text/csv;charset=utf-8"}));
  const link = document.createElement("a");
  link.href = url;
  link.download = `scheme-facts-fy${year}-through-${months[month-1]}.csv`;
  link.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
});
window.addEventListener("hashchange",render);
render();
