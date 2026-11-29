/* CampusFest Growth Center UI. Needs globals: D (data), Engine. */
const E = Engine.make(D);
const $ = s => document.querySelector(s);
const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const fmt = n => (n == null || isNaN(n) ? "n/a" : Math.round(n).toLocaleString("en-IN"));
const inr = n => (n == null || isNaN(n) ? "n/a" : "₹" + Math.round(n).toLocaleString("en-IN"));
const pct = (n, d = 0) => (n == null || isNaN(n) ? "n/a" : (n * 100).toFixed(d) + "%");
const D0 = Date.UTC(2025, 0, 15);
const isoOf = d => new Date(D0 + d * 864e5).toISOString().slice(0, 10);
const dayOfIso = s => Math.round((Date.parse(s + "T00:00:00Z") - D0) / 864e5);
const longDate = d => new Date(D0 + d * 864e5).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
const KEY = "campusfest_growth_center_v1";

/* ---------- state + persistence ---------- */
const SEED_TASKS = [
  { title: "Build T-7 / T-2 / T-0 reminder sequence (WhatsApp/SMS + calendar add) for Paid Social and Creator registrants", camp: 1, owner: "Arjun Verma", due: "2025-04-25", status: "todo", kpi: "Show rate", by: "plan" },
  { title: "Set up 20% holdout to measure reminder uplift on show rate", camp: 1, owner: "Dev Malhotra", due: "2025-04-24", status: "todo", kpi: "Show rate uplift (pp)", by: "plan" },
  { title: "Create college-club organiser pack (group code, bulk registration, club leaderboard)", camp: 3, owner: "Meera Iyer", due: "2025-04-30", status: "todo", kpi: "Registrations per club", by: "plan" },
  { title: "Launch friend-invite loop with tracked invite links", camp: 4, owner: "Dev Malhotra", due: "2025-05-05", status: "todo", kpi: "Invites per registrant", by: "plan" },
  { title: "Rebuild Paid Social around retargeting and look-alikes; cut broad prospecting by 30%", camp: 1, owner: "Arjun Verma", due: "2025-05-08", status: "todo", kpi: "Cost per verified visitor", by: "plan" },
  { title: "Pause new Creator Partners spend until show rate reaches 65%", camp: 2, owner: "Nisha Rao", due: "2025-04-23", status: "todo", kpi: "Show rate", by: "plan" },
  { title: "Add scanner lanes so the gate can clear about 525 check-ins/hour at peak", camp: -1, owner: "Nisha Rao", due: "2025-05-12", status: "todo", kpi: "Peak check-ins/hour", by: "plan" },
  { title: "Weekly growth review: spend, cost per visitor and show rate against thresholds", camp: -1, owner: "Meera Iyer", due: "2025-04-28", status: "doing", kpi: "All funnel KPIs", by: "plan" }
].map((t, i) => Object.assign({ id: "T" + (i + 1) }, t));
const BASE_SPEND = [42000, 93000, 59000, 31000, 19000, 14000, 16000];
const DEF = () => ({
  tab: "overview", asOf: E.END, today: "2025-04-21", tasks: JSON.parse(JSON.stringify(SEED_TASKS)), adj: [], ov: {}, nextId: 100,
  st: { scaleRatio: 0.9, cutRatio: 1.5, showFloor: 0.65 },
  plan: { spend: [52000, 65000, 35000, 50000, 35000, 16000, 20000], e: 0.7, show: [0, 0.65, 0.65, 0, 0, 0, 0], walk: 0, reminder: 6000 },
  fcShow: 0.65, chat: []
});
let S = DEF(), memStore = null;
function load() { try { const r = localStorage.getItem(KEY); if (r) S = Object.assign(DEF(), JSON.parse(r)); } catch (e) { if (memStore) S = memStore; } }
function save() { memStore = S; try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* storage unavailable: state stays in memory */ } if (typeof queueSync === "function") queueSync(); }
load();

/* ---------- helpers ---------- */
const M = () => E.metrics(S.asOf, S.adj);
const TG = () => E.targetsAt(S.asOf, S.ov);
const cname = i => (i >= 0 && D.campaigns[i] ? D.campaigns[i].name : "General");
function bar(v, goal, marker) {
  const w = Math.min(100, goal ? (v / goal) * 100 : 0);
  return '<div class="bar"><i style="width:' + w.toFixed(1) + '%;background:' + (v >= goal ? "var(--acc2)" : "var(--acc)") + '"></i>' + (marker != null ? '<u style="left:' + Math.min(100, marker * 100).toFixed(1) + '%"></u>' : "") + "</div>";
}
function lineChart(series, goals, W, H) {
  W = W || 720; H = H || 250; const pl = 48, pr = 12, pt = 10, pb = 26;
  const n = series[0].data.length; const mx = Math.max(1, ...series.flatMap(s => s.data), ...goals.map(g => g.val)) * 1.06;
  const x = i => pl + (i / Math.max(1, n - 1)) * (W - pl - pr), y = v => H - pb - (v / mx) * (H - pt - pb);
  let g = '<svg viewBox="0 0 ' + W + " " + H + '" width="100%" role="img" aria-label="Cumulative funnel progress against targets">';
  for (let k = 0; k <= 4; k++) { const v = (mx / 4) * k; g += '<line x1="' + pl + '" x2="' + (W - pr) + '" y1="' + y(v) + '" y2="' + y(v) + '" stroke="#e4e7ee"/><text x="' + (pl - 6) + '" y="' + (y(v) + 4) + '" text-anchor="end">' + fmt(v) + "</text>"; }
  for (let i = 0; i < n; i += 14) g += '<text x="' + x(i) + '" y="' + (H - 8) + '" text-anchor="middle">' + E.dateOf(i) + "</text>";
  goals.forEach(o => { g += '<line x1="' + pl + '" x2="' + (W - pr) + '" y1="' + y(o.val) + '" y2="' + y(o.val) + '" stroke="' + o.color + '" stroke-dasharray="5 4"/><text x="' + (W - pr) + '" y="' + (y(o.val) - 4) + '" text-anchor="end" style="fill:' + o.color + '">' + esc(o.name) + " " + fmt(o.val) + "</text>"; });
  series.forEach(s => { g += '<polyline fill="none" stroke="' + s.color + '" stroke-width="2.2" points="' + s.data.map((v, i) => x(i).toFixed(1) + "," + y(v).toFixed(1)).join(" ") + '"/>'; });
  const lg = series.map((s, i) => '<text x="' + (pl + 8 + i * 130) + '" y="' + (pt + 8) + '" style="fill:' + s.color + ';font-weight:700">' + esc(s.name) + "</text>").join("");
  return g + lg + "</svg>";
}
function fbars(rows, base) {
  return rows.map(r => '<div class="fbar"><span class="l">' + esc(r[0]) + '</span><span class="b"><i style="width:' + Math.max(1, Math.min(100, (r[1] / base) * 100)).toFixed(1) + '%;background:' + (r[3] || "var(--acc)") + '"></i></span><span class="n"><b>' + fmt(r[1]) + "</b> " + (r[2] || "") + "</span></div>").join("");
}
function forecast(m) {
  const asOf = m.asOf;
  if (asOf >= E.EV0) return null;
  const len = 14, a = E.metrics(asOf, S.adj), b = E.metrics(Math.max(asOf - len, 0), S.adj);
  const perDay = Math.max(0, (a.tot.regs - b.tot.regs) / Math.max(1, asOf - Math.max(asOf - len, 0)));
  const left = E.EV0 - 1 - asOf; const regsF = a.tot.regs + perDay * left;
  const net = a.tot.regs ? (a.tot.regs - a.tot.cancelled) / a.tot.regs : 1;
  return { perDay, left, regsF, visF: regsF * net * S.fcShow, net };
}

/* ---------- views ---------- */
function vOverview() {
  const m = M(), t = TG(), tot = m.tot, ser = E.series(S.asOf, S.adj), post = S.asOf >= E.EV0;
  const paceFrac = Math.min(1, S.asOf / E.EV0);
  const kp = (lab, v, goal, sub, marker) => '<div class="card kpi"><h3>' + lab + '</h3><div class="v">' + fmt(v) + ' <span class="note">/ ' + fmt(goal) + "</span></div>" + bar(v, goal, marker) + '<div class="s">' + pct(v / goal) + " of target. " + sub + "</div></div>";
  const fc = forecast(m);
  const ts = S.tasks, todayD = dayOfIso(S.today);
  const open = ts.filter(x => x.status !== "done").length, over = ts.filter(x => x.status !== "done" && dayOfIso(x.due) < todayD).length;
  const alerts = [];
  if (tot.spend > t.budget) alerts.push(["bad", "Spend " + inr(tot.spend) + " is over the " + inr(t.budget) + " approved cap."]);
  else if (tot.spend > 0.9 * t.budget) alerts.push(["warn", "Spend is at " + pct(tot.spend / t.budget) + " of the " + inr(t.budget) + " cap."]);
  const dg = E.diagnose(m, S.st);
  dg.filter(x => x.verdict === "Fix" || x.verdict === "Cut").forEach(x => alerts.push(["warn", x.name + ": " + x.why]));
  if (post && tot.visitors < t.visitors) alerts.push(["bad", "Verified visitors are " + fmt(t.visitors - tot.visitors) + " short of the " + fmt(t.visitors) + " target."]);
  if (!post && tot.regs < paceFrac * t.registrations * 0.9) alerts.push(["warn", "Registrations are behind a straight-line pace to the " + fmt(t.registrations) + " goal."]);
  if (over) alerts.push(["bad", over + " action item(s) are overdue on the Actions board."]);
  const fcCard = fc ? '<div class="card"><h3>Forecast to event day</h3><div class="v" style="font-size:22px;font-weight:700">~' + fmt(fc.visF) + ' visitors</div><div class="note">Run-rate of ' + fc.perDay.toFixed(1) + " registrations/day over the last 14 days for " + fc.left + " more days gives ~" + fmt(fc.regsF) + " registrations. Applying the share not cancelled (" + pct(fc.net) + ") and an assumed show rate of <input type='number' id='fcShow' value='" + S.fcShow + "' step='0.01' min='0.3' max='0.95' style='width:70px'>. The show rate is an assumption: the real one is only known after the event, so it is not taken from later data.</div></div>"
    : '<div class="card"><h3>Event result</h3><div class="v" style="font-size:22px;font-weight:700">' + fmt(tot.visitors) + ' distinct verified visitors</div><div class="note">' + fmt(tot.campaignVisitors) + " came through campaigns and " + fmt(tot.walkInVisitors) + " were walk-ins with no campaign. Check-in rows (" + fmt(E.gate().events) + ") are higher than visitors because people re-enter across the two days.</div></div>";
  return '<div class="grid g4">' +
    kp("Identified people", tot.identified, t.identified, fmt(tot.walkInIdentified) + " are walk-ins.", paceFrac) +
    kp("People registered", tot.regs, t.registrations, pct(tot.regs / tot.identifiedCampaign) + " of campaign-identified people.", paceFrac) +
    kp("Verified visitors", tot.visitors, t.visitors, post ? "Distinct, admitted and verified." : "Opens on 12 Apr.", null) +
    '<div class="card kpi"><h3>Marketing spend</h3><div class="v">' + inr(tot.spend) + ' <span class="note">/ ' + inr(t.budget) + "</span></div>" + bar(tot.spend, t.budget) + '<div class="s">' + (tot.campaignVisitors ? inr(tot.cpv) + " per campaign visitor. " : "") + inr(tot.cpr) + " per registration.</div></div></div>" +
    '<div class="grid g2" style="margin-top:14px"><div class="card"><h3>Progress against targets (' + esc(t.label) + ")</h3>" +
    lineChart([{ name: "Identified", color: "#3b5bdb", data: ser.ident }, { name: "Registered", color: "#0ca678", data: ser.regs }, { name: "Visitors", color: "#e8590c", data: ser.vis }],
      [{ name: "identified goal", val: t.identified, color: "#3b5bdb" }, { name: "visitor goal", val: t.visitors, color: "#e8590c" }]) + "</div>" +
    '<div class="card"><h3>Funnel</h3><div class="note">People (identified, de-duplicated)</div>' +
    fbars([["Identified", tot.identified, ""], ["Registered", tot.regs, pct(tot.regs / tot.identified) + " of identified"], ["Confirmed (latest status)", tot.confirmed, pct(tot.confirmed / tot.regs) + " of registered"], ["Verified visitors", tot.visitors, post ? pct(tot.visitors / tot.regs) + " of registered*" : ""]], Math.max(1, tot.identified)) +
    '<div class="note" style="margin-top:8px">Anonymous platform counts (events, not people)</div>' +
    fbars([["Impressions", tot.impressions, ""], ["Clicks", tot.clicks, pct(tot.clicks / tot.impressions, 1)], ["Landing sessions", tot.sessions, pct(tot.sessions / tot.clicks) + " of clicks"], ["Registration starts", tot.regStarts, pct(tot.regStarts / tot.sessions) + " of sessions"]], Math.max(1, tot.impressions), "#868e96") +
    '<div class="note">*Visitors include walk-ins, so this ratio can exceed the campaign show rate.</div></div></div>' +
    '<div class="grid g2" style="margin-top:14px">' + fcCard +
    '<div class="card"><h3>Alerts and actions</h3>' + (alerts.length ? alerts.map(a => '<div style="margin:5px 0"><span class="' + (a[0] === "bad" ? "badc" : "warnc") + '">●</span> ' + esc(a[1]) + "</div>").join("") : "<div>No alerts at this date.</div>") +
    '<div class="note" style="margin-top:8px">' + open + " open action item(s), " + over + " overdue, as of " + longDate(todayD) + ". See the Actions tab.</div></div></div>";
}

function vCampaigns() {
  const m = M(), dg = E.diagnose(m, S.st), post = S.asOf >= E.EV0, anchor = Math.min(S.asOf, E.EV0 - 1), win = E.window(anchor, 14, S.adj);
  const tag = v => '<span class="tag t-' + ({ Scale: "scale", Fix: "fix", Cut: "cut", Hold: "ok" }[v] || "ok") + '">' + v + "</span>";
  const rows = m.per.map((p, i) => "<tr><td><b>" + esc(p.name) + "</b><br><span class='note'>" + esc(p.owner) + "</span></td><td>" + inr(p.spend) + "</td><td>" + fmt(p.identified) + "</td><td>" + fmt(p.regs) + "</td><td>" + pct(p.regRate) + "</td><td>" + pct(p.cancelRate, 1) + "</td><td>" + fmt(p.visitors) + "</td><td>" + pct(p.showRate) + "</td><td>" + inr(p.cpr) + "</td><td>" + (post ? inr(p.cpv) : "n/a") + "</td><td>" + pct(p.optOutRate, 1) + "</td><td>" + tag(dg[i].verdict) + "</td></tr>").join("");
  const moves = win.map(w => ({ w, d: w.cur.regs - w.prev.regs })).sort((a, b) => Math.abs(b.d) - Math.abs(a.d)).slice(0, 4);
  const mv = moves.map(({ w, d }) => {
    const sp = w.cur.spend - w.prev.spend; let why = "";
    if (w.cprCur && w.cprPrev) why = " Cost per registration " + (w.cprCur > w.cprPrev ? "rose" : "fell") + " " + Math.abs(Math.round((w.cprCur / w.cprPrev - 1) * 100)) + "% (" + inr(w.cprPrev) + " to " + inr(w.cprCur) + ").";
    return "<li><b>" + esc(w.name) + "</b>: registrations " + (d >= 0 ? "+" : "") + d + " (" + w.prev.regs + " to " + w.cur.regs + "), spend " + (sp >= 0 ? "+" : "-") + inr(Math.abs(sp)) + "." + why + "</li>";
  }).join("");
  const leaks = dg.filter(x => x.leak).map(x => "<li><b>" + esc(x.name) + "</b>: biggest leak is <i>" + x.leak.stage + "</i> (" + Math.round(x.leak.gap * 100) + "% worse than the median channel).</li>").join("");
  return '<div class="card"><h3>Campaign scorecard as of ' + longDate(S.asOf) + "</h3><div style='overflow:auto'><table><tr><th>Campaign</th><th>Spend</th><th>Identified</th><th>Registered</th><th>Reg. rate</th><th>Cancelled</th><th>Visitors</th><th>Show rate</th><th>Cost/reg.</th><th>Cost/visitor</th><th>Opt-out</th><th>Verdict</th></tr>" + rows + "</table></div>" +
    '<div class="note" style="margin-top:6px">Visitors are attributed to the campaign recorded on the person\'s registration; walk-ins (' + fmt(m.tot.walkInVisitors) + ") have no campaign. Before the event, verdicts use cost per registration. Attribution is observational, not proof of causation.</div></div>" +
    '<div class="grid g2" style="margin-top:14px"><div class="card"><h3>What changed in the 14 days to ' + longDate(anchor) + '</h3><ul style="margin:0;padding-left:18px">' + (mv || "<li>No movement.</li>") + '</ul></div><div class="card"><h3>Where the funnel leaks</h3><ul style="margin:0;padding-left:18px">' + (leaks || "<li>No stage is more than 8% worse than the median.</li>") + "</ul></div></div>" +
    '<div class="card" style="margin-top:14px"><h3>Verdict thresholds (editable)</h3><div class="row"><label>Scale if cost ≤ <input id="thScale" type="number" step="0.05" value="' + S.st.scaleRatio + '" style="width:70px">× median</label><label>Cut if cost ≥ <input id="thCut" type="number" step="0.1" value="' + S.st.cutRatio + '" style="width:70px">× median</label><label>Fix if show rate < <input id="thShow" type="number" step="0.01" value="' + S.st.showFloor + '" style="width:70px"></label></div></div>';
}

function planCalc() {
  const P = S.plan, r = E.plan(P.spend, { elasticity: P.e, showTarget: P.show, walkInUplift: P.walk, reminderCost: P.reminder });
  return r;
}
function planRowHtml(i, x) {
  const P = S.plan, b = E.baselineSeason();
  return fmt(x.visitors) + " visitors, " + inr(x.cpv) + " each<br>show rate target <input data-show='" + i + "' type='number' step='0.01' min='0' max='1' value='" + (P.show[i] || "") + "' placeholder='" + pct(b.per[i].showRate) + "' style='width:62px'>";
}
function planResHtml() {
  const t = E.targetsAt(E.END, S.ov), r = planCalc(), P = S.plan;
  const sens = [0.5, 0.7, 0.9].map(e => "<td>" + fmt(E.plan(P.spend, { elasticity: e, showTarget: P.show, walkInUplift: P.walk, reminderCost: P.reminder }).visitors) + "</td>").join("");
  const over = r.spend > t.budget, g = E.gate();
  return '<h3>Projected result</h3><div class="v" style="font-size:30px;font-weight:700">' + fmt(r.visitors) + ' visitors</div><div class="' + (over ? "badc" : "good") + '">Spend ' + inr(r.spend) + " of " + inr(t.budget) + " cap" + (over ? " (OVER CAP)" : "") + "</div>" +
    "<table style='margin-top:10px'><tr><th>Compare</th><th>Visitors</th><th>Gap</th></tr><tr><td>2025 actual</td><td>" + fmt(r.baseVisitors) + "</td><td>" + (r.visitors - r.baseVisitors >= 0 ? "+" : "") + fmt(r.visitors - r.baseVisitors) + "</td></tr><tr><td>Revised target</td><td>" + fmt(t.visitors) + "</td><td>" + (r.visitors - t.visitors >= 0 ? "+" : "") + fmt(r.visitors - t.visitors) + "</td></tr></table>" +
    "<h3 style='margin-top:14px'>Sensitivity to the exponent</h3><table><tr><th>Exponent</th><th>0.5</th><th>0.7</th><th>0.9</th></tr><tr><td>Visitors</td>" + sens + "</tr></table>" +
    '<div class="note" style="margin-top:10px">Walk-ins in the plan: ' + fmt(r.walkIns) + ". Gate check: last season peaked at " + g.peakPerHour + " check-ins per hour with " + g.eventsPerVisitor.toFixed(2) + " check-ins per visitor, so " + fmt(r.visitors) + " visitors needs about " + fmt(g.peakPerHour * r.visitors / r.baseVisitors) + " check-ins per hour at peak.</div>";
}
function vPlanner() {
  const r = planCalc(), P = S.plan;
  const sl = r.rows.map((x, i) => '<div class="sl"><span>' + esc(x.name) + '</span><input type="range" min="0" max="' + (BASE_SPEND[i] * 2.2) + '" step="1000" value="' + P.spend[i] + '" data-plan="' + i + '"><span id="plval' + i + '">' + inr(P.spend[i]) + '</span><span class="note" id="plrow' + i + '">' + planRowHtml(i, x) + "</span></div>").join("");
  const preset = (n, lab) => '<button class="btn ghost sm" data-preset="' + n + '">' + lab + "</button>";
  return '<div class="grid gp"><div class="card"><h3>Budget reallocation planner</h3><div class="row" style="margin-bottom:8px">' + preset("base0", "2025 actuals") + preset("base", "Base plan") + preset("stretch", "Stretch plan") + '<label>Diminishing returns exponent <select id="plE">' + [0.5, 0.7, 0.9, 1].map(v => "<option" + (v === P.e ? " selected" : "") + ">" + v + "</option>").join("") + '</select></label><label>Reminder program cost <input id="plRem" type="number" step="1000" value="' + P.reminder + '" style="width:80px"></label><label>Walk-in uplift <input id="plWalk" type="number" step="0.05" value="' + P.walk + '" style="width:70px"></label></div>' + sl +
    '<div class="note">Model: visitors = last season\'s visitors \u00D7 (new spend / old spend)^exponent \u00D7 (new show rate / old show rate). An exponent below 1 means each extra rupee buys fewer visitors. Last season\'s data cannot identify this exponent (weekly spend was lumpy and had no controlled variation), so it is an assumption. Test it with the holdouts on the Actions tab.</div></div><div class="card" id="planRes">' + planResHtml() + "</div></div>";
}

function vActions() {
  const todayD = dayOfIso(S.today);
  const rows = S.tasks.map(t => { const over = t.status !== "done" && dayOfIso(t.due) < todayD; return "<tr><td style='white-space:normal;max-width:420px'>" + esc(t.title) + (t.by === "ai" ? " <span class='pill'>AI-proposed</span>" : "") + "</td><td>" + esc(cname(t.camp)) + "</td><td>" + esc(t.owner) + "</td><td class='" + (over ? "badc" : "") + "'>" + esc(t.due) + (over ? " (overdue)" : "") + "</td><td>" + esc(t.kpi || "") + "</td><td><select data-st='" + t.id + "'>" + ["todo", "doing", "done"].map(s => "<option" + (s === t.status ? " selected" : "") + ">" + s + "</option>").join("") + "</select></td><td><button class='btn ghost sm' data-del='" + t.id + "'>Delete</button></td></tr>"; }).join("");
  const co = ["<option value='-1'>General</option>"].concat(D.campaigns.map((c, i) => "<option value='" + i + "'>" + esc(c.name) + "</option>")).join("");
  const ow = [...new Set(D.campaigns.map(c => c.owner))].map(o => "<option>" + esc(o) + "</option>").join("");
  const cnt = s => S.tasks.filter(t => t.status === s).length;
  return '<div class="card"><h3>Action board</h3><div class="row"><span class="pill">' + cnt("todo") + " to do</span><span class='pill'>" + cnt("doing") + " doing</span><span class='pill'>" + cnt("done") + " done</span><button class='btn ghost sm' id='restoreSeed' style='margin-left:auto'>Restore starter actions</button><label>Today for this board <input type='date' id='todayIn' value='" + S.today + "'></label></div>" +
    "<div style='overflow:auto;margin-top:8px'><table><tr><th>Action</th><th>Campaign</th><th>Owner</th><th>Due</th><th>KPI</th><th>Status</th><th></th></tr>" + rows + "</table></div></div>" +
    '<div class="card" style="margin-top:14px"><h3>Add action</h3><div class="row"><input id="ntTitle" placeholder="What needs to happen?" style="flex:1;min-width:260px"><select id="ntCamp">' + co + '</select><select id="ntOwner">' + ow + '</select><input type="date" id="ntDue" value="' + isoOf(dayOfIso(S.today) + 7) + '"><input id="ntKpi" placeholder="KPI" style="width:140px"><button class="btn" id="ntAdd">Add</button></div></div>';
}

function vData() {
  const q = D.quality, t = TG();
  const ac = D.campaigns.map((c, i) => "<option value='" + i + "'>" + esc(c.name) + "</option>").join("");
  const adj = S.adj.map((a, i) => "<tr><td>" + a.type + "</td><td>" + esc(cname(a.camp)) + "</td><td>" + esc(isoOf(a.day)) + "</td><td>" + fmt(a.amount) + "</td><td><button class='btn ghost sm' data-deladj='" + i + "'>Remove</button></td></tr>").join("");
  return '<div class="grid g2"><div class="card"><h3>Targets and budget cap (override)</h3><div class="note">Current plan in force on ' + longDate(S.asOf) + ": " + esc(t.label) + ". Leave a box empty to use the plan value.</div><div class='row' style='margin-top:8px'>" +
    ["identified", "registrations", "visitors", "budget"].map(k => "<label>" + k + " <input data-ov='" + k + "' type='number' value='" + (S.ov[k] || "") + "' placeholder='" + t[k] + "' style='width:100px'></label>").join("") + "</div>" +
    '<h3 style="margin-top:16px">Log a data change</h3><div class="note">Add a spend, identified, registration or visitor adjustment. Every dashboard, the planner baseline and the AI analyst recompute from it.</div><div class="row" style="margin-top:8px"><select id="adType"><option>spend</option><option>identified</option><option>registrations</option><option>visitors</option></select><select id="adCamp">' + ac + '</select><input id="adDate" type="date" value="' + isoOf(Math.min(S.asOf, E.END)) + '"><input id="adAmt" type="number" placeholder="amount (negative for a credit)" style="width:190px"><button class="btn" id="adAdd">Add</button></div>' +
    (S.adj.length ? "<table style='margin-top:8px'><tr><th>Type</th><th>Campaign</th><th>Date</th><th>Amount</th><th></th></tr>" + adj + "</table>" : '<div class="note" style="margin-top:8px">No adjustments logged.</div>') +
    '<div style="margin-top:14px"><button class="btn ghost" id="resetAll">Reset everything to the source data</button></div></div>' +
    '<div class="card"><h3>Data quality and definitions</h3><ul style="margin:0;padding-left:18px"><li>' + q.daily_rows_raw + " daily marketing rows, " + q.daily_rows_dedup + " after removing repeated activity IDs (" + q.negative_spend_rows + " rows are vendor credits and reduce spend).</li><li>" + q.checkin_rows_raw + " check-in rows, " + q.checkin_rows_dedup + " after de-duplication; " + fmt(D.checkins.length) + " are admitted and verified external check-ins.</li><li>" + q.people_total + " people records; " + q.non_external_people + " internal, staff or test records are excluded. " + q.external + " external people remain.</li><li>A visitor is a distinct external person with at least one admitted, verified check-in. Check-ins are not visitors.</li><li>Registration status uses the latest history version on or before the selected date; a new status is not a new person.</li><li>Everything is dated: later outcomes never appear in an earlier snapshot.</li><li>Spend is net ledger debits less credits (tax not modelled). Impressions, clicks, sessions and registration starts are anonymous events, not people.</li></ul></div></div>";
}

/* ---------- analyst (tools shared by live AI and offline fallback) ---------- */
const dayFromAny = v => { if (v == null || v === "") return S.asOf; if (typeof v === "number") return Math.max(0, Math.min(E.END, v)); const d = dayOfIso(String(v).slice(0, 10)); return isNaN(d) ? S.asOf : Math.max(0, Math.min(E.END, d)); };
const campIdx = v => { if (v == null || v === "") return -2; const s = String(v).toLowerCase(); const i = D.campaigns.findIndex(c => c.name.toLowerCase() === s || c.id.toLowerCase() === s || c.name.toLowerCase().includes(s)); return i; };
function compactMetrics(m, tg) {
  return { as_of: isoOf(m.asOf), targets_in_force: tg, totals: { spend_inr: m.tot.spend, identified_people: m.tot.identified, registered_people: m.tot.regs, confirmed_registrations: m.tot.confirmed, cancelled: m.tot.cancelled, verified_visitors: m.tot.visitors, campaign_visitors: m.tot.campaignVisitors, walk_in_visitors: m.tot.walkInVisitors, cost_per_registration_inr: m.tot.cpr, cost_per_campaign_visitor_inr: m.tot.cpv, impressions: m.tot.impressions, clicks: m.tot.clicks, landing_sessions: m.tot.sessions, registration_starts: m.tot.regStarts },
    campaigns: m.per.map(p => ({ name: p.name, owner: p.owner, spend_inr: p.spend, identified: p.identified, registered: p.regs, confirmed: p.confirmed, cancelled: p.cancelled, visitors: p.visitors, registration_rate: p.regRate, show_rate: p.showRate, cancel_rate: p.cancelRate, opt_out_rate: p.optOutRate, cost_per_registration_inr: p.cpr, cost_per_visitor_inr: p.cpv })) };
}
const TOOLS = {
  get_metrics: { description: "Funnel, spend and per-campaign metrics as of a date (default: the dashboard date). Includes targets in force. Use for any question about current numbers.", inputSchema: { type: "object", properties: { as_of_date: { type: "string", description: "YYYY-MM-DD, 2025-01-15 to 2025-04-20" } } },
    execute: i => { const d = dayFromAny(i && i.as_of_date); return compactMetrics(E.metrics(d, S.adj), E.targetsAt(d, S.ov)); } },
  compare_windows: { description: "Spend, registrations, identified people and clicks per campaign in the last N days up to a date versus the N days before. Use to explain what changed.", inputSchema: { type: "object", properties: { as_of_date: { type: "string" }, days: { type: "number" }, campaign: { type: "string" } } },
    execute: i => { const d = (i && i.as_of_date) ? dayFromAny(i.as_of_date) : Math.min(S.asOf, E.EV0 - 1), n = Math.max(3, Math.min(60, (i && i.days) || 14)); let w = E.window(d, n, S.adj); const c = campIdx(i && i.campaign); if (c >= 0) w = w.filter(x => x.idx === c); return { as_of: isoOf(d), window_days: n, campaigns: w.map(x => ({ name: x.name, last: x.cur, previous: x.prev, cost_per_reg_last: x.cprCur, cost_per_reg_previous: x.cprPrev })) }; } },
  diagnose_campaigns: { description: "Rule-based verdicts (Scale/Hold/Fix/Cut), reasons and the biggest funnel leak per campaign, with the thresholds used.", inputSchema: { type: "object", properties: { as_of_date: { type: "string" } } },
    execute: i => { const d = dayFromAny(i && i.as_of_date), m = E.metrics(d, S.adj); return { as_of: isoOf(d), thresholds: S.st, basis: d >= E.EV0 ? "cost per verified visitor" : "cost per registration (pre-event)", results: E.diagnose(m, S.st).map(x => ({ name: x.name, verdict: x.verdict, reason: x.why, biggest_leak: x.leak ? x.leak.stage : null })) }; } },
  run_scenario: { description: "Project verified visitors for a budget allocation using last season's funnel as the baseline. spend_by_campaign maps campaign name to INR. Optional show_rate_by_campaign (0-1), elasticity (diminishing-returns exponent, default 0.7), reminder_cost_inr and walk_in_uplift.", inputSchema: { type: "object", properties: { spend_by_campaign: { type: "object" }, show_rate_by_campaign: { type: "object" }, elasticity: { type: "number" }, reminder_cost_inr: { type: "number" }, walk_in_uplift: { type: "number" } }, required: ["spend_by_campaign"] },
    execute: i => { const sp = D.campaigns.map((c, k) => { const o = (i.spend_by_campaign || {}); const key = Object.keys(o).find(x => campIdx(x) === k); return key ? Number(o[key]) : E.baselineSeason().per[k].spend; }); const sh = D.campaigns.map((c, k) => { const o = (i.show_rate_by_campaign || {}); const key = Object.keys(o).find(x => campIdx(x) === k); return key ? Number(o[key]) : 0; }); const r = E.plan(sp, { elasticity: i.elasticity, showTarget: sh, reminderCost: i.reminder_cost_inr || 0, walkInUplift: i.walk_in_uplift || 0 }); const t = E.targetsAt(E.END, S.ov); return { projected_visitors: Math.round(r.visitors), total_spend_inr: r.spend, budget_cap_inr: t.budget, within_cap: r.spend <= t.budget, visitor_target: t.visitors, season_2025_actual_visitors: r.baseVisitors, assumptions: "elasticity " + (i.elasticity == null ? 0.7 : i.elasticity) + " is an assumption; last season's data cannot identify it", by_campaign: r.rows.map(x => ({ name: x.name, spend: x.spend, visitors: Math.round(x.visitors) })) }; } },
  list_actions: { description: "List the actions on the team's Actions board with owner, due date and status.", inputSchema: { type: "object", properties: {} }, execute: () => ({ today: S.today, actions: S.tasks.map(t => ({ id: t.id, title: t.title, campaign: cname(t.camp), owner: t.owner, due: t.due, status: t.status })) }) },
  propose_action: { description: "Propose a new action for the Actions board. It is NOT created until the user clicks Confirm in the chat. Only propose when the user asks to turn a recommendation into a task.", inputSchema: { type: "object", properties: { title: { type: "string" }, campaign: { type: "string" }, owner: { type: "string" }, due_date: { type: "string" }, kpi: { type: "string" } }, required: ["title"] },
    execute: i => { const c = campIdx(i.campaign); const p = { title: String(i.title).slice(0, 200), camp: c >= 0 ? c : -1, owner: i.owner || (c >= 0 ? D.campaigns[c].owner : "Meera Iyer"), due: (i.due_date || isoOf(dayOfIso(S.today) + 7)).slice(0, 10), kpi: i.kpi || "", status: "todo", by: "ai" }; S._pending = S._pending || []; S._pending.push(p); return { status: "pending_user_confirmation", proposal: p }; } },
  data_quality: { description: "Counts of duplicates removed, excluded record types and definitions used.", inputSchema: { type: "object", properties: {} }, execute: () => D.quality }
};
const INSTR = "You are the Growth Analyst embedded in the CampusFest 2025 Growth Center (a fictional two-day college festival, 12-13 April 2025, history 15 Jan-20 Apr 2025, currency INR). Work ONLY from the app's tools; never use outside knowledge for campaign numbers. Rules: (1) call tools before stating any figure; (2) cite figures with the as-of date; (3) separate measured facts from assumptions and inferences, and note that campaign attribution is observational; (4) the data has no revenue, demographics, per-person cost or causal uplift, so say plainly when a question cannot be answered and what data would answer it; (5) visitors are distinct verified external people, not check-in rows; (6) never leak later outcomes into an earlier date; (7) recommend what to scale, fix or stop with the reasoning and give a check you would run; (8) to create a task, call propose_action and tell the user to press Confirm; (9) be concise: short paragraphs or a few bullets, no tables unless asked. The dashboard is currently at " + "{ASOF}" + ".";

function localAnswer(q) {
  const s = q.toLowerCase(), d = S.asOf, m = E.metrics(d, S.adj), t = E.targetsAt(d, S.ov), post = d >= E.EV0;
  const used = []; const use = n => used.push(n);
  let out = "";
  const mv = s.match(/(\d+(?:\.\d+)?)\s*(k|lakh|l)?\s*(?:inr|rs|rupees|\u20B9)?\s*(?:from)\s+([a-z ]+?)\s+(?:to|into)\s+([a-z ]+)/);
  const wantAction = /(turn|convert|make|create|add)\b.*\b(action|task|todo)|\b(action|task)\b.*\b(recommendation)/.test(s);
  if (wantAction) {
    const fix = E.diagnose(E.metrics(E.END, S.adj), S.st).find(x => x.verdict === "Fix");
    if (fix) { const r = TOOLS.propose_action.execute({ title: "Run a T-7/T-2/T-0 reminder sequence with a 20% holdout for " + fix.name + " registrants to lift the " + pct(E.metrics(E.END, S.adj).per[fix.idx].showRate) + " show rate", campaign: fix.name, kpi: "Show rate uplift (pp)" }); use("propose_action"); return { text: "I drafted this action from the top recommendation (" + fix.name + " is the largest leak: " + fix.why + "). Press Confirm below to add it to the Actions board; nothing is created until you do.", used }; }
  }
  if (mv) {
    let amt = parseFloat(mv[1]); if (mv[2] === "k") amt *= 1000; else if (mv[2] === "lakh" || mv[2] === "l") amt *= 100000; else if (amt < 1000) amt *= 1000;
    const a = campIdx(mv[3].trim()), b = campIdx(mv[4].trim());
    if (a >= 0 && b >= 0 && a !== b) {
      use("run_scenario"); const base = E.baselineSeason(), sp = base.per.map(p => p.spend); const cut = Math.min(amt, sp[a]); sp[a] -= cut; sp[b] += cut;
      const run = e => E.plan(sp, { elasticity: e, reminderCost: 0 }).visitors, bv = base.tot.visitors;
      return { text: "Scenario on last season's baseline (assumption: diminishing-returns exponent 0.7): move " + inr(cut) + " from " + cname(a) + " to " + cname(b) + ".\n- Projected verified visitors: " + fmt(run(0.7)) + " vs " + fmt(bv) + " actual (" + (run(0.7) - bv >= 0 ? "+" : "") + fmt(run(0.7) - bv) + ").\n- Range across exponents 0.5 to 0.9: " + fmt(run(0.5)) + " to " + fmt(run(0.9)) + ".\n- Total spend is unchanged (" + inr(base.tot.spend) + ").\nCaveat: the exponent is an assumption because last season had no controlled spend variation; validate with a holdout before shifting the full amount.", used };
    }
  }
  const best = (k, asc) => m.per.filter(p => p[k] != null).sort((a, b) => (asc ? a[k] - b[k] : b[k] - a[k]));
  if (/\b(revenue|profit|income|gender|demograph\w*|age group|nps|satisf\w*|sentiment|incremental|causal|causation|caused|which college|per person)\b/.test(s)) {
    out = "The data cannot answer that. It has no revenue, demographic, satisfaction or experiment/holdout fields, and campaign attribution is observational, so I cannot establish causal or incremental effects. What would answer it: a holdout test (for causal effect), a post-event survey (for demographics and satisfaction) or sponsor/ticket revenue records (for revenue).";
  } else if (/behind|target|gap|short|goal|on track/.test(s)) {
    use("get_metrics"); out = "As of " + isoOf(d) + " (plan: " + t.label + "):\n- Identified people: " + fmt(m.tot.identified) + " vs " + fmt(t.identified) + " (" + pct(m.tot.identified / t.identified) + ")\n- Registered people: " + fmt(m.tot.regs) + " vs " + fmt(t.registrations) + " (" + pct(m.tot.regs / t.registrations) + ")\n- Verified visitors: " + fmt(m.tot.visitors) + " vs " + fmt(t.visitors) + " (" + pct(m.tot.visitors / t.visitors) + ")\n- Spend: " + inr(m.tot.spend) + " of the " + inr(t.budget) + " cap.";
    const dg = E.diagnose(m, S.st).filter(x => x.verdict === "Fix" || x.verdict === "Cut"); use("diagnose_campaigns");
    if (dg.length) out += "\nBiggest drags: " + dg.map(x => x.name + " (" + x.why + ")").join(" ");
  } else if (/best|worst|cheap|expens|cost|cac|cpv|efficien|roi|channel|campaign/.test(s)) {
    use("get_metrics"); const k = post ? "cpv" : "cpr", lab = post ? "cost per verified visitor" : "cost per registration (pre-event)"; const a = best(k, true);
    out = "Ranked by " + lab + " as of " + isoOf(d) + ":\n" + a.map((p, i) => (i + 1) + ". " + p.name + ": " + inr(p[k]) + " (spend " + inr(p.spend) + (post ? ", show rate " + pct(p.showRate) : "") + ")").join("\n") + "\nCaveat: attribution is observational, so this shows association, not proven causal efficiency.";
  } else if (/show|no-show|cancel|attend|turn ?out|leak|drop/.test(s)) {
    use("diagnose_campaigns"); const a = best("showRate", true); out = post ? "Show rate (registered to verified visitor), lowest first:\n" + a.map(p => "- " + p.name + ": " + pct(p.showRate) + " (cancelled " + pct(p.cancelRate, 1) + ")").join("\n") : "Show rate is unknown before the event (it is only measurable after 12 Apr). Pre-event I can compare cancellations: " + best("cancelRate", false).map(p => p.name + " " + pct(p.cancelRate, 1)).join(", ") + ".";
  } else if (/budget|spend|cap|overspend/.test(s)) {
    use("get_metrics"); out = "Spend as of " + isoOf(d) + ": " + inr(m.tot.spend) + " of the " + inr(t.budget) + " cap (" + pct(m.tot.spend / t.budget) + "), leaving " + inr(t.budget - m.tot.spend) + ".\n" + m.per.map(p => "- " + p.name + ": " + inr(p.spend)).join("\n");
  } else if (/scenario|reallocat|shift|move|what if|plan|recommend|should|scale|stop|cut/.test(s)) {
    use("diagnose_campaigns"); use("run_scenario"); const r = planCalc(); const dg = E.diagnose(E.metrics(E.END, S.adj), S.st);
    out = "Recommendation (based on full-season data):\n" + dg.map(x => "- " + x.name + ": " + x.verdict + ". " + x.why).join("\n") + "\nThe saved plan on the Planner tab projects about " + fmt(r.visitors) + " visitors for " + inr(r.spend) + " (assumes diminishing-returns exponent " + S.plan.e + ", which the data cannot confirm; test it with a holdout).";
  } else if (/task|action|todo|overdue/.test(s)) {
    use("list_actions"); out = S.tasks.map(t => "- [" + t.status + "] " + t.title + " (" + t.owner + ", due " + t.due + ")").join("\n");
  } else if (/quality|dedup|duplicate|clean/.test(s)) {
    use("data_quality"); out = "Cleaning applied: " + D.quality.daily_rows_raw + " to " + D.quality.daily_rows_dedup + " marketing rows, " + D.quality.checkin_rows_raw + " to " + D.quality.checkin_rows_dedup + " check-in rows, " + D.quality.non_external_people + " non-external people excluded.";
  } else {
    use("get_metrics"); out = "Offline analyst: I can answer about targets and gaps, channel cost and ranking, show and cancellation rates, budget, recommendations, actions and data quality. At " + isoOf(d) + " there are " + fmt(m.tot.identified) + " identified people, " + fmt(m.tot.regs) + " registered and " + fmt(m.tot.visitors) + " verified visitors on " + inr(m.tot.spend) + ". Try a more specific question.";
  }
  return { text: out, used };
}
function md(s) {
  const lines = esc(s).split("\n"); let h = "", ul = false;
  lines.forEach(l => { const b = l.replace(/\*\*(.+?)\*\*/g, "<b>$1</b>"); if (/^\s*[-*] /.test(l)) { if (!ul) { h += "<ul style='margin:4px 0;padding-left:18px'>"; ul = true; } h += "<li>" + b.replace(/^\s*[-*] /, "") + "</li>"; } else { if (ul) { h += "</ul>"; ul = false; } h += b + "<br>"; } });
  return h + (ul ? "</ul>" : "");
}

/* ---------- hosted backends: Gemini proxy (/api/chat) and Supabase sync ---------- */
let aiProvider = "Claude", CFG = null, syncState = "off", syncTimer = null, syncMsg = "";
const SYNC_KEYS = ["tasks", "adj", "ov", "st", "plan", "fcShow", "nextId"];
async function getCfg() {
  if (CFG) return CFG;
  try { const r = await fetch("/api/config", { cache: "no-store" }); CFG = r.ok ? await r.json() : { ai: false }; } catch (e) { CFG = { ai: false }; }
  return CFG;
}
function toGeminiSchema(s) { return s; }
async function geminiSample(hist, opts) {
  const tools = opts.tools || [], byName = {};
  tools.forEach(t => byName[t.name] = t);
  const sys = hist[0].content.split("\n\nConversation:\n")[0];
  const contents = hist.map((h, i) => ({ role: h.role === "user" ? "user" : "model", parts: [{ text: i === 0 ? hist[0].content.split("\n\nConversation:\n")[1] || hist[0].content : h.content }] }));
  const decl = tools.map(t => ({ name: t.name, description: t.description, parameters: t.inputSchema }));
  for (let turn = 0; turn < 6; turn++) {
    const r = await fetch("/api/chat", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ system: sys, contents, tools: decl }) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { const e = new Error(j.error || ("HTTP " + r.status)); e.code = r.status; throw e; }
    const parts = (j.content && j.content.parts) || [];
    contents.push({ role: "model", parts });            // unchanged, so thought signatures are preserved
    const calls = parts.filter(p => p.functionCall);
    if (!calls.length) return { text: parts.filter(p => p.text && !p.thought).map(p => p.text).join("").trim() };
    const resp = [];
    for (const c of calls) {
      let out; const t = byName[c.functionCall.name];
      try { out = t ? await t.execute(c.functionCall.args || {}) : { error: "unknown tool" }; } catch (e) { out = { error: String(e.message || e) }; }
      resp.push({ functionResponse: { name: c.functionCall.name, response: { result: out } } });
    }
    contents.push({ role: "user", parts: resp });
  }
  throw new Error("too many tool rounds");
}
function sbHeaders(extra) { return Object.assign({ apikey: CFG.supabaseAnonKey, Authorization: "Bearer " + CFG.supabaseAnonKey, "content-type": "application/json" }, extra || {}); }
function pickShared() { const o = {}; SYNC_KEYS.forEach(k => o[k] = S[k]); return o; }
function syncChip() { const c = document.getElementById("syncChip"); if (!c) return; const m = { off: "Saved in this browser only", ok: "Shared board saved (Supabase)", saving: "Saving to Supabase...", err: "Supabase unreachable, saved locally" }; c.textContent = m[syncState] || ""; c.className = "chip " + syncState; c.title = syncMsg; }
async function initSync() {
  const c = await getCfg(); if (!c.supabaseUrl || !c.supabaseAnonKey) { syncState = "off"; syncChip(); return; }
  try {
    const r = await fetch(c.supabaseUrl + "/rest/v1/growth_state?id=eq.shared&select=state,updated_at", { headers: sbHeaders() });
    if (!r.ok) throw new Error("HTTP " + r.status);
    const rows = await r.json();
    if (rows.length && rows[0].state && Array.isArray(rows[0].state.tasks)) { SYNC_KEYS.forEach(k => { if (rows[0].state[k] !== undefined) S[k] = rows[0].state[k]; }); memStore = S; try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} syncState = "ok"; render(); }
    else { syncState = "saving"; await pushSync(); }
  } catch (e) { syncState = "err"; syncMsg = String(e.message || e); }
  syncChip();
}
async function pushSync() {
  if (!CFG || !CFG.supabaseUrl || !CFG.supabaseAnonKey || syncState === "off") return;
  try {
    const r = await fetch(CFG.supabaseUrl + "/rest/v1/growth_state?on_conflict=id", { method: "POST", headers: sbHeaders({ Prefer: "resolution=merge-duplicates,return=minimal" }), body: JSON.stringify({ id: "shared", state: pickShared(), updated_at: new Date().toISOString() }) });
    if (!r.ok) throw new Error("HTTP " + r.status);
    syncState = "ok"; syncMsg = "";
  } catch (e) { syncState = "err"; syncMsg = String(e.message || e); }
  syncChip();
}
function queueSync() { if (!CFG || !CFG.supabaseUrl || syncState === "off") return; syncState = "saving"; syncChip(); clearTimeout(syncTimer); syncTimer = setTimeout(pushSync, 700); }

let chatBusy = false, sampleFn = null, sampleState = "checking", lastAiError = "", liveText = "";
const QUICK = ["Why are we behind the visitor target?", "Which channel has the worst cost per visitor and why?", "What would happen if we moved 20k from Paid Social to College Partnerships?", "Which campaign had the best ROI on revenue?", "Turn your top recommendation into an action"];
function vAnalyst() {
  const msgs = S.chat.map(c => c.role === "user" ? '<div class="m u">' + esc(c.text) + "</div>" : '<div class="m a">' + md(c.text) + (c.used && c.used.length ? "<div>" + c.used.map(u => '<span class="chip">' + esc(u) + "</span>").join("") + "</div>" : "") + "</div>").join("");
  const pend = (S._pending || []).map((p, i) => '<div class="prop"><b>Proposed action</b>: ' + esc(p.title) + '<div class="note">' + esc(cname(p.camp)) + " | " + esc(p.owner) + " | due " + esc(p.due) + " | KPI " + esc(p.kpi || "n/a") + '</div><button class="btn sm" data-conf="' + i + '">Confirm and add to board</button> <button class="btn ghost sm" data-dis="' + i + '">Dismiss</button></div>').join("");
  const mode = sampleState === "live" ? "Live AI (" + aiProvider + ") calling the app's own data tools" : sampleState === "checking" ? "Connecting to live AI..." : "Offline analyst (rule-based, same data tools). Live AI is unavailable in this view.";
  return '<div class="card chat"><div class="row"><h3 style="margin:0">AI growth analyst</h3><span class="pill">' + esc(mode) + '</span>' + (sampleState !== "live" ? '<button class="btn ghost sm" id="reconnectAI">Reconnect live AI</button>' : "") + '<span class="note" style="margin-left:auto">Data date: ' + longDate(S.asOf) + '</span></div>' + (lastAiError ? '<div class="note badc">Last live-AI problem: ' + esc(lastAiError) + "</div>" : "") + '<div class="qs">' + QUICK.map(q => "<button data-q=\"" + esc(q) + '">' + esc(q) + "</button>").join("") + '</div><div class="msgs" id="msgs">' + (msgs || '<div class="note">Ask about the funnel, channels, targets, scenarios or actions. Answers come from the live app data; ask something the data cannot answer to see how it handles uncertainty.</div>') + (chatBusy ? '<div class="m a">' + (liveText ? md(liveText) : "Analysing...") + "</div>" : "") + pend + '</div><div class="row"><input id="chatIn" placeholder="Ask the analyst..." style="flex:1;min-width:240px"><button class="btn" id="chatSend">Send</button><button class="btn ghost" id="chatClr">Clear</button></div></div>';
}
async function ask(q) {
  if (!q.trim() || chatBusy) return; S.chat.push({ role: "user", text: q }); chatBusy = true; render();
  let text = "", used = [];
  try {
    if (sampleFn) {
      let hist = S.chat.slice(-8).map(c => ({ role: c.role === "user" ? "user" : "assistant", content: c.text }));
      while (hist.length && hist[0].role !== "user") hist.shift();
      hist[0] = { role: "user", content: INSTR.replace("{ASOF}", isoOf(S.asOf) + " (day " + S.asOf + ")") + "\n\nConversation:\n" + hist[0].content };
      const tools = Object.keys(TOOLS).map(n => ({ name: n, description: TOOLS[n].description, inputSchema: TOOLS[n].inputSchema, execute: inp => { used.push(n); return TOOLS[n].execute(inp || {}); } }));
      liveText = ""; const r = await sampleFn(hist, { tools, cache: false, modelTier: "default", onText: x => { liveText = x.text || ""; const ms = $("#msgs"); if (ms && S.tab === "analyst") { const b = ms.querySelector(".m.a:last-of-type"); } } }); text = r.text || ""; lastAiError = "";
      if (!text) throw new Error("empty");
    } else throw new Error("offline");
  } catch (e) { const r = localAnswer(q); text = r.text; used = r.used; if (e && e.message !== "offline") { lastAiError = (e.code ? e.code + ": " : "") + (e.message || "unknown error"); text += "\n(Live AI could not answer this one, so the offline analyst did. Press Reconnect live AI and try again.)"; } } liveText = "";
  S.chat.push({ role: "assistant", text, used: [...new Set(used)] }); chatBusy = false; save(); render();
}
async function initAI() {
  lastAiError = "";
  try {
    const c = window.claude && window.claude.use ? await window.claude.use("sample") : null;
    if (c) { sampleFn = c; sampleState = "live"; aiProvider = "Claude"; }
    else {
      const cfg = await getCfg();
      if (cfg.ai) { sampleFn = geminiSample; sampleState = "live"; aiProvider = "Gemini"; } else { sampleFn = null; sampleState = "offline"; }
    }
  } catch (e) { sampleFn = null; sampleState = "offline"; lastAiError = String((e && e.message) || e); }
  if (S.tab === "analyst") render();
}

/* ---------- shell + events ---------- */
const TABS = [["overview", "Overview"], ["campaigns", "Campaigns"], ["planner", "Planner"], ["actions", "Actions"], ["analyst", "AI Analyst"], ["data", "Data & targets"]];
function render() {
  $("#asofLab").textContent = longDate(S.asOf); $("#asof").value = S.asOf;
  $("#nav").innerHTML = TABS.map(t => '<button data-tab="' + t[0] + '" class="' + (S.tab === t[0] ? "on" : "") + '">' + t[1] + "</button>").join("");
  const v = { overview: vOverview, campaigns: vCampaigns, planner: vPlanner, actions: vActions, analyst: vAnalyst, data: vData }[S.tab];
  const keep = document.activeElement && document.activeElement.id === "chatIn" ? $("#chatIn").value : null;
  $("#view").innerHTML = v();
  if (keep != null && $("#chatIn")) { $("#chatIn").value = keep; $("#chatIn").focus(); }
  const ms = $("#msgs"); if (ms) ms.scrollTop = ms.scrollHeight;
}
document.addEventListener("click", e => {
  const g = (a) => e.target.closest("[" + a + "]"); let el;
  if ((el = g("data-tab"))) { S.tab = el.dataset.tab; save(); render(); if (S.tab === "analyst" && sampleState !== "live") initAI(); }
  else if ((el = g("data-preset"))) { const p = el.dataset.preset; if (p === "base0") { S.plan.spend = BASE_SPEND.slice(); S.plan.show = [0, 0, 0, 0, 0, 0, 0]; S.plan.reminder = 0; S.plan.walk = 0; } if (p === "base") { S.plan.spend = [52000, 65000, 35000, 50000, 35000, 16000, 20000]; S.plan.show = [0, 0.65, 0.65, 0, 0, 0, 0]; S.plan.reminder = 6000; S.plan.walk = 0; } if (p === "stretch") { S.plan.spend = [55000, 60000, 32000, 58000, 40000, 19000, 24000]; S.plan.show = [0.8, 0.65, 0.65, 0, 0.82, 0, 0]; S.plan.reminder = 6000; S.plan.walk = 0.2; } save(); render(); }
  else if ((el = g("data-del"))) { S.tasks = S.tasks.filter(t => t.id !== el.dataset.del); save(); render(); }
  else if (e.target.id === "ntAdd") { const t = $("#ntTitle").value.trim(); if (!t) return; S.tasks.push({ id: "T" + S.nextId++, title: t, camp: +$("#ntCamp").value, owner: $("#ntOwner").value, due: $("#ntDue").value, kpi: $("#ntKpi").value, status: "todo", by: "user" }); save(); render(); }
  else if (e.target.id === "adAdd") { const a = +$("#adAmt").value; if (!a) return; S.adj.push({ type: $("#adType").value, camp: +$("#adCamp").value, day: Math.max(0, dayOfIso($("#adDate").value)), amount: a }); save(); render(); }
  else if ((el = g("data-deladj"))) { S.adj.splice(+el.dataset.deladj, 1); save(); render(); }
  else if (e.target.id === "restoreSeed") { const have = new Set(S.tasks.map(t => t.title)); SEED_TASKS.forEach(t => { if (!have.has(t.title)) S.tasks.push(Object.assign({}, t, { id: "T" + S.nextId++ })); }); save(); render(); }
  else if (e.target.id === "reconnectAI") { sampleState = "checking"; render(); initAI(); }
  else if (e.target.id === "resetAll") { S = DEF(); save(); render(); }
  else if ((el = g("data-q"))) { ask(el.dataset.q); }
  else if (e.target.id === "chatSend") { const v = $("#chatIn").value; $("#chatIn").value = ""; ask(v); }
  else if (e.target.id === "chatClr") { S.chat = []; S._pending = []; save(); render(); }
  else if ((el = g("data-conf"))) { const p = S._pending.splice(+el.dataset.conf, 1)[0]; if (p) { S.tasks.push(Object.assign({ id: "T" + S.nextId++ }, p)); save(); render(); } }
  else if ((el = g("data-dis"))) { S._pending.splice(+el.dataset.dis, 1); render(); }
});
document.addEventListener("change", e => {
  const t = e.target;
  if (t.id === "asof") { S.asOf = +t.value; save(); render(); }
  else if (t.dataset.st) { const x = S.tasks.find(k => k.id === t.dataset.st); if (x) x.status = t.value; save(); render(); }
  else if (t.id === "todayIn") { S.today = t.value || S.today; save(); render(); }
  else if (t.id === "fcShow") { S.fcShow = +t.value || 0.65; save(); render(); }
  else if (t.id === "thScale") { S.st.scaleRatio = +t.value || 0.9; save(); render(); }
  else if (t.id === "thCut") { S.st.cutRatio = +t.value || 1.5; save(); render(); }
  else if (t.id === "thShow") { S.st.showFloor = +t.value || 0.65; save(); render(); }
  else if (t.id === "plE") { S.plan.e = +t.value; save(); render(); }
  else if (t.id === "plRem") { S.plan.reminder = +t.value || 0; save(); render(); }
  else if (t.id === "plWalk") { S.plan.walk = +t.value || 0; save(); render(); }
  else if (t.dataset.show != null) { S.plan.show[+t.dataset.show] = +t.value || 0; save(); render(); }
  else if (t.dataset.ov) { const v = +t.value; if (v) S.ov[t.dataset.ov] = v; else delete S.ov[t.dataset.ov]; save(); render(); }
});
document.addEventListener("input", e => { const t = e.target; if (t.id === "asof") { S.asOf = +t.value; $("#asofLab").textContent = longDate(S.asOf); } else if (t.dataset.plan != null) { S.plan.spend[+t.dataset.plan] = +t.value; save(); const r = planCalc(); r.rows.forEach((x, i) => { $("#plval" + i).textContent = inr(S.plan.spend[i]); if (!$("#plrow" + i).contains(document.activeElement)) $("#plrow" + i).innerHTML = planRowHtml(i, x); }); $("#planRes").innerHTML = planResHtml(); } });
document.addEventListener("keydown", e => { if (e.key === "Enter" && e.target.id === "chatIn") { const v = e.target.value; e.target.value = ""; ask(v); } });
document.addEventListener("change", e => { if (e.target.id === "asof") render(); });
render(); initAI(); initSync();
window.__app = { S: () => S, E, TOOLS, localAnswer, planCalc };
